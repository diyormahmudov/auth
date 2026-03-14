import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthDto } from 'src/dto/auth.dto';
import { Tokens } from 'src/types/tokens.type';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
    @Post('signup')
    async signup(@Body() dto:AuthDto):Promise<Tokens>{
      return this.authService.signup(dto)
    }

    @Post('signin')
    async signin(@Body() dto: AuthDto):Promise<Tokens>{
      return this.authService.signin(dto)
    }

    @Post()
    async logout(){}

    @Post()
    async refreshTokens(){}

}
