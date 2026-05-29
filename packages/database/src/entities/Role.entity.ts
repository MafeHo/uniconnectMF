import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { User } from './User.entity';
import { Access } from './Access.entity';

@Entity('role')
export class Role {
  @PrimaryGeneratedColumn()
  id_role: number;

  @Column({ unique: true })
  name: string;

  @OneToMany(() => User, (u) => u.role)
  users: User[];

  @OneToMany(() => Access, (a) => a.role)
  accesses: Access[];
}
