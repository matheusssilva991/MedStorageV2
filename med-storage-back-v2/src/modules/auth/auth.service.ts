import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../user/schema/user.schema';
import { UserService } from '../user/user.service';

/**
 * Serviço de autenticação
 *
 * Responsável por gerenciar a autenticação de usuários usando JWT:
 * - Validação de credenciais (email e senha)
 * - Geração de tokens de acesso
 * - Verificação de tokens
 * - Recuperação de dados do usuário autenticado
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Valida as credenciais do usuário
   *
   * @param email - Email do usuário
   * @param password - Senha em texto plano
   * @returns Usuário autenticado
   * @throws UnauthorizedException se a senha estiver incorreta
   */
  async validateUser(email: string, password: string) {
    const user = await this.userService.findOneByEmail(email);

    // Compara a senha fornecida com o hash armazenado no banco
    if (await bcrypt.compare(password, user.password)) {
      return user;
    }
    throw new UnauthorizedException('Senha incorreta.');
  }

  /**
   * Cria um token JWT de acesso para o usuário
   *
   * @param user - Objeto do usuário autenticado
   * @returns Objeto contendo o token de acesso
   */
  async createToken(user: User) {
    // Gera o token JWT com informações do usuário no payload
    const accessToken = await this.jwtService.signAsync(
      {
        sub: user._id,      // ID do usuário como subject
        name: user.name,    // Nome do usuário
        email: user.email,  // Email do usuário
        role: user.role,    // Função/papel do usuário
      },
      {
        secret: process.env.SECRET_KEY,
        expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRATION),
      },
    );

    return { accessToken };
  }

  /**
   * Verifica a validade de um token JWT
   *
   * @param token - Token JWT a ser verificado
   * @returns Payload decodificado do token
   * @throws BadRequestException se o token for inválido ou expirado
   */
  async checkToken(token: string) {
    try {
      return await this.jwtService.verifyAsync(token, {
        secret: process.env.SECRET_KEY,
      });
    } catch (error) {
      throw new BadRequestException(error);
    }
  }

  /**
   * Realiza o login do usuário
   *
   * @param email - Email do usuário
   * @param password - Senha do usuário
   * @returns Token de acesso JWT
   */
  async login(email: string, password: string) {
    const user = await this.validateUser(email, password);
    return await this.createToken(user);
  }

  /**
   * Retorna os dados do usuário autenticado a partir do token
   *
   * @param token - Token JWT do usuário
   * @returns Dados completos do usuário (sem a senha)
   */
  async me(token: string) {
    const user = this.jwtService.decode(token);
    delete user['password'];
    return await this.userService.findOneByEmail(user.email);
  }
}
