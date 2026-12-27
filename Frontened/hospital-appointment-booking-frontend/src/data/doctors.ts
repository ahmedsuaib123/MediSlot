export type Doctor = {
  doctorid: number;
  userid: number;
  fullname: string;
  specialization: string;
  consultationFee: number;
  experienceYear: number;
  profilePictureUrl: string | null;
};

export type DoctorSlot = {
  slotid: number;
  doctorid: number;
  doctorname: string;
  slotDate: string;
  start_time: string;
  end_time: string;
  status: "AVAILABLE" | "BOOKED";
};

export type PublicDoctor = Doctor & {
  availableSlots: DoctorSlot[];
};