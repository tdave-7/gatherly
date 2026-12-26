import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request } from 'express';
import type { AuthUser } from './auth.types';


export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly issuer: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    if (!supabaseUrl) {
      throw new Error('SUPABASE_URL is not configured in environment variables');
    }

    this.issuer = `${supabaseUrl}/auth/v1`;
    
    this.jwks = createRemoteJWKSet(
      new URL(`${this.issuer}/.well-known/jwks.json`),
    );
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing or malformed Authorization header');
    }

    try {
     
      const { payload } = await jwtVerify(token, this.jwks, {
        issuer: this.issuer,
        audience: 'authenticated',
      });

      if (!payload.sub) {
        throw new UnauthorizedException('Token is missing subject (sub) claim');
      }

      const metadata = payload.user_metadata;
      const fullName =
        metadata !== null && typeof metadata === 'object'
          ? this.getMetadataName(metadata)
          : undefined;

      request.user = {
        id: payload.sub,
        email: typeof payload.email === 'string' ? payload.email : undefined,
        fullName,
      };

      return true;
    } catch  {
      
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader) return null;

    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) return null;

    return token;
  }

  private getMetadataName(metadata: object): string | undefined {
    const values = metadata as Record<string, unknown>;
    const fullName = values.full_name ?? values.name;
    return typeof fullName === 'string' && fullName.trim()
      ? fullName.trim()
      : undefined;
  }
}