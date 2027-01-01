import { HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { EmailService } from '../src/email/email.service.js';
import {
  EmailOtp,
  OtpPurpose,
} from '../src/email/entities/email-otp.entity.js';

// Mock Email Sending
function mockEmailSending(emailService: EmailService) {
  return vi.spyOn(emailService, 'sendEmail').mockResolvedValue(undefined);
}

describe('Email OTP Concurrency (PostgreSQL)', () => {
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let emailService: EmailService;
  let sendEmailSpy: ReturnType<typeof mockEmailSending>;

  const testEmail = `otp-concurrency-${Date.now()}@example.com`;

  // Initialize Testing Module
  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    dataSource = moduleRef.get(DataSource);

    emailService = moduleRef.get(EmailService, {
      strict: false,
    });

    sendEmailSpy = mockEmailSending(emailService);
  });

  // Cleanup Test Data
  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.getRepository(EmailOtp).delete({
        email: testEmail,
      });
    }

    await moduleRef?.close();
  });

  // Verify Concurrent OTP Requests
  it('should allow only one simultaneous OTP request for the same email and purpose', async () => {
    const results = await Promise.allSettled([
      emailService.generateAndSendOtp(
        testEmail,
        OtpPurpose.EMAIL_VERIFICATION,
      ),
      emailService.generateAndSendOtp(
        testEmail,
        OtpPurpose.EMAIL_VERIFICATION,
      ),
    ]);

    const successfulRequests = results.filter(
      result => result.status === 'fulfilled',
    );

    const rejectedRequests = results.filter(
      result => result.status === 'rejected',
    );

    expect(successfulRequests).toHaveLength(1);
    expect(rejectedRequests).toHaveLength(1);

    if (rejectedRequests[0].status === 'rejected') {
      expect(rejectedRequests[0].reason).toBeInstanceOf(
        HttpException,
      );

      expect(rejectedRequests[0].reason.getStatus()).toBe(429);
    }

    const otpRecords = await dataSource
      .getRepository(EmailOtp)
      .find({
        where: {
          email: testEmail,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
        },
      });

    expect(otpRecords).toHaveLength(1);
    expect(sendEmailSpy).toHaveBeenCalledOnce();
  });
});