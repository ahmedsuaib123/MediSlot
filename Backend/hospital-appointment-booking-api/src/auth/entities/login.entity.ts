import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';

import { Users } from '../../users/entities/users.entity.js';

@Entity('login')
export class Login {
  @PrimaryColumn({
    type: 'int',
  })
  userid: number;

  @Column({
    type: 'varchar',
    length: 150,
    unique: true,
  })
  email: string;

  @Column({
    type: 'varchar',
    length: 255,
    select: false,
  })
  password_hash: string;

  @OneToOne(() => Users, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'userid',
    referencedColumnName: 'userid',
  })
  user: Users;
}