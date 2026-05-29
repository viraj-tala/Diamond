import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { users, type Database } from "@diamond/db";
import type { AuthUser, LoginInput, LoginResponse, RegisterInput, Role } from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import type { JwtPayload } from "./strategies/jwt.strategy";

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly jwt: JwtService,
  ) {}

  async login(input: LoginInput): Promise<LoginResponse> {
    const email = input.email.toLowerCase();
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) throw new UnauthorizedException("Invalid email or password");

    const ok = await bcrypt.compare(input.password, user.password);
    if (!ok) throw new UnauthorizedException("Invalid email or password");

    return this.issueToken(user);
  }

  async register(input: RegisterInput): Promise<AuthUser> {
    const email = input.email.toLowerCase();
    const [exists] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (exists) throw new ConflictException("Email already in use");

    const password = await bcrypt.hash(input.password, 10);
    const [user] = await this.db
      .insert(users)
      .values({ name: input.name, email, password, role: input.role as Role })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
      });
    return user;
  }

  private issueToken(user: AuthUser): LoginResponse {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
    const accessToken = this.jwt.sign(payload);
    return {
      accessToken,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }
}
