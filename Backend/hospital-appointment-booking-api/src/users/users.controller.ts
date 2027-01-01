import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  ParseIntPipe,
  Query,
  Req,
  DefaultValuePipe,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  Header,
  StreamableFile,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiConsumes,
  ApiProduces,
} from '@nestjs/swagger';

import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Express } from 'express';

import { UsersService } from './users.service.js';
import { CreateUserDto } from './dtos/create-user.dto.js';
import { UpdateUserDto } from './dtos/update-user.dto.js';
import { UserRole } from './entities/users.entity.js';
import { Roles } from '../auth/roles/roles.decorator.js';

type AuthenticatedRequest = Request & {
  user: {
    id: number;
    role: UserRole;
  };
};

@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // ==========================================
  // UPLOAD PROFILE PICTURE
  // ==========================================

  @Post('me/profile-picture')
  @HttpCode(200)
  @Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.PATIENT)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload or replace my profile picture',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Profile picture uploaded successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or missing image.',
  })
  @ApiResponse({
    status: 413,
    description: 'File exceeds 2 MB.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  uploadProfilePicture(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.uploadProfilePicture(
      req.user.id,
      file,
    );
  }

  // ==========================================
  // GET PROFILE PICTURE
  // ==========================================

  @Get('me/profile-picture')
  @Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.PATIENT)
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'View my profile picture',
  })
  @ApiProduces('image/jpeg', 'image/png', 'image/webp')
  @ApiResponse({
    status: 200,
    description: 'Profile picture retrieved successfully.',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Profile picture not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  async getProfilePicture(
    @Req() req: AuthenticatedRequest,
  ): Promise<StreamableFile> {
    const { buffer, contentType } =
      await this.usersService.getProfilePicture(
        req.user.id,
      );

    return new StreamableFile(buffer, {
      type: contentType,
    });
  }

  // ==========================================
  // DELETE PROFILE PICTURE
  // ==========================================

  @Delete('me/profile-picture')
  @Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.PATIENT)
  @ApiOperation({
    summary: 'Delete my profile picture',
  })
  @ApiResponse({
    status: 200,
    description: 'Profile picture deleted successfully.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  deleteProfilePicture(
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.deleteProfilePicture(
      req.user.id,
    );
  }

  // ==========================================
  // CREATE USER
  // ==========================================

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create a new user',
  })
  @ApiBody({
    type: CreateUserDto,
  })
  @ApiResponse({
    status: 201,
    description: 'User created successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid user information.',
  })
  @ApiResponse({
    status: 409,
    description: 'User already exists.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Only administrators can create users.',
  })
  createUser(
    @Body() createUserDto: CreateUserDto,
  ) {
    return this.usersService.createUser(
      createUserDto,
    );
  }

  // ==========================================
  // GET ALL USERS WITH SEARCH & FILTER
  // ==========================================

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Search and list users',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'role',
    required: false,
    enum: UserRole,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Administrator access required.',
  })
  getAllUsers(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe)
    page: number,

    @Query('limit', new DefaultValuePipe(10), ParseIntPipe)
    limit: number,

    @Query('role')
    role?: UserRole,

    @Query('search')
    search?: string,
  ) {
    return this.usersService.getAllUsers(
      page,
      limit,
      role,
      search,
    );
  }

  // ==========================================
  // GET USER BY ID
  // ==========================================

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get a user by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'User retrieved successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Only administrators can access this endpoint.',
  })
  getUserById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.getUserById(id);
  }

  // ==========================================
  // DEACTIVATE USER
  // ==========================================

  @Patch(':id/deactivate')
  @Roles(UserRole.ADMIN, UserRole.PATIENT)
  @ApiOperation({
    summary: 'Deactivate a user account',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'User deactivated successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Access denied.',
  })
  deactivateUser(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.deactivateUser(
      id,
      req.user.id,
      req.user.role,
    );
  }

  // ==========================================
  // ACTIVATE USER
  // ==========================================

  @Patch(':id/activate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Activate a user account',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'User activated successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Only administrators can activate users.',
  })
  activateUser(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.activateUser(
      id,
      req.user.id,
      req.user.role,
    );
  }

  // ==========================================
  // UPDATE USER
  // ==========================================

  @Patch(':id')
  @ApiOperation({
    summary: 'Update user information',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiBody({
    type: UpdateUserDto,
  })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid user information.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Access denied.',
  })
  updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.updateUser(
      id,
      updateUserDto,
      req.user.id,
      req.user.role,
    );
  }

  // ==========================================
  // PERMANENTLY DELETE USER
  // ==========================================

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Permanently delete a user',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'User permanently deleted successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Only administrators can delete users.',
  })
  permanentlyDeleteUser(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.permanentlyDeleteUser(
      id,
      req.user.id,
      req.user.role,
    );
  }
}