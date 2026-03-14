import { ForbiddenException, Injectable } from '@nestjs/common';
import { AuthDto } from 'src/dto/auth.dto';
import  * as bcrypt from 'bcrypt';
import { Tokens } from 'src/types/tokens.type';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AuthService {
    constructor(private readonly prisma: PrismaService,
        private readonly jwtService : JwtService
    ){}
    async hashData(data:string){
        return bcrypt.hash(data,10)
    }

    async updateRtHash(userId: number, rt: string){
        const hash = await this.hashData(rt)
        await this.prisma.user.update({
            where: {
                id: userId
            },
            data:{
                hashedRt : hash
            }
        })
    }

    async getTokens (userId : number, email : string):Promise<Tokens>{
        const [at, rt] = await Promise.all([
            this.jwtService.signAsync(
                {sub: userId, email},
                {
                    secret: ' at-secret-key',
                    expiresIn: '15m',
                },
            ),

            this.jwtService.signAsync(
                {sub : userId, email},
                {
                    secret: 'rt-secret',
                    expiresIn: '7d',
                }

            )
        ])
        
         return {
             access_token: at,
             refresh_token: rt,
         }
    }

    async signup(dto:AuthDto):Promise<Tokens>{
        const hash = await this.hashData(dto.password)
        try{
        const user = await this.prisma.user.create({
            data:{
                email: dto.email,
                hash,
            }
        })
        const tokens = await this.getTokens( user.id, user.email)
            await this.updateRtHash(user.id,tokens.refresh_token)

            return tokens

    }catch(error){
        if (error.code =='P2002'){
            throw new Error ('User with this email already exists')
        }
        throw error
    }

    }
    async signin(dto:AuthDto):Promise<Tokens>{
        const findUser = await  this.prisma.user.findUnique({
            where:{
                email: dto.email
            }
        })
        if(!findUser){
            throw new ForbiddenException('user not found')
        }

        const pasMatch = await bcrypt.compare(dto.password, findUser.hash)
        if(!pasMatch){
            throw new ForbiddenException('incorrect password')
        }

        const tokens = await this.getTokens( findUser.id, findUser.email)
        await this.updateRtHash(findUser.id, tokens.refresh_token)

        return tokens
    }
    async logout(){}
    async refreshTokens(){}
}
