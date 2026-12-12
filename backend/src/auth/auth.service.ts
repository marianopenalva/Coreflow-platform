import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const emailNormalized = dto.email.trim().toLowerCase();

    const existing = await this.pool.query(
      'SELECT id FROM usuarios WHERE email = $1',
      [emailNormalized],
    );

    if (existing.rowCount && existing.rowCount > 0) {
      throw new ConflictException('Ya existe un usuario registrado con ese correo.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nombre, email, rol, creado_en`,
      [dto.nombre.trim(), emailNormalized, passwordHash, dto.rol],
    );

    const user = result.rows[0];
    const token = await this.signToken({
      sub: user.id,
      email: user.email,
      rol: user.rol,
    });

    return {
      access_token: token,
      user,
    };
  }

  async login(dto: LoginDto) {
    const emailNormalized = dto.email.trim().toLowerCase();

    const result = await this.pool.query(
      'SELECT id, nombre, email, password_hash, rol FROM usuarios WHERE email = $1',
      [emailNormalized],
    );

    const user = result.rows[0];
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    const token = await this.signToken({
      sub: user.id,
      email: user.email,
      rol: user.rol,
    });

    return {
      access_token: token,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    };
  }

  private signToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }
}