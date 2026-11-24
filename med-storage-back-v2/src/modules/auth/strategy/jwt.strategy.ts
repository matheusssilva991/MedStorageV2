import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { isObjectIdOrHexString } from 'mongoose';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserService } from '../../user/user.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly userService: UserService,
  ) {
    super({
      secretOrKey: config.getOrThrow<string>('SECRET_KEY'),
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: { sub?: unknown; exp?: unknown }) {
    if (
      typeof payload.sub !== 'string' ||
      !isObjectIdOrHexString(payload.sub) ||
      typeof payload.exp !== 'number'
    ) {
      throw new UnauthorizedException();
    }

    const user = await this.userService.findSessionUser(payload.sub);
    if (!user) throw new UnauthorizedException();
    return user;
  }
}
