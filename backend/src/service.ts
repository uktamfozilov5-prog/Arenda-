import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Req, UnauthorizedException, UseGuards, CanActivate, ExecutionContext, ForbiddenException, BadRequestException, Inject } from '@nestjs/common';
import { IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Request } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Database } from './store.js';

const secret=()=>process.env.JWT_SECRET ?? 'development-only-secret-change-before-deploy-123456';
type User={id:number;email:string;name:string;role:'USER'|'ADMIN'};
type Req=Request & {user?:User};
class AllowGuard implements CanActivate { canActivate(){return true;} }
const publicUser=(u:any):User=>({id:u.id,email:u.email,name:u.name,role:u.role});
class SignupDto { @IsEmail() email!:string; @IsString() @MinLength(8) password!:string; @IsString() @MinLength(2) name!:string }
class SigninDto { @IsEmail() email!:string; @IsString() @MinLength(1) password!:string }
class ListingDto { @IsString() @MinLength(3) title!:string; @IsIn(['HOUSE','ROOM']) type!:string; @IsString() @MinLength(10) description!:string; @IsNumber() @Min(1) pricePerNight!:number; @IsString() city!:string; @IsString() address!:string; @IsInt() @Min(1) guestsCount!:number; @IsInt() @Min(1) roomsCount!:number; @IsArray() images!:string[]; @IsArray() amenities!:string[]; @IsOptional() @IsBoolean() isAvailable?:boolean }
class BookingDto { @IsString() checkIn!:string; @IsString() checkOut!:string }
class StatusDto { @IsIn(['PENDING','CONFIRMED','CANCELLED']) status!:string }

class AuthGuard implements CanActivate {
  constructor(@Inject(Database) private readonly database:Database){}
  canActivate(ctx:ExecutionContext){const req=ctx.switchToHttp().getRequest<Req>(); const h=req.headers.authorization; if(!h?.startsWith('Bearer ')) throw new UnauthorizedException('Требуется вход'); try {const p=jwt.verify(h.slice(7),secret()) as jwt.JwtPayload; const sub=Number(p.sub); if(!Number.isInteger(sub))throw new Error();const u=this.database.db.prepare('SELECT * FROM users WHERE id=?').get(sub) as any; if(!u) throw new Error(); req.user=publicUser(u); return true;}catch(e){console.error('JWT authentication failed:',e);throw new UnauthorizedException('Сессия истекла, войдите снова');}}
}
class AdminGuard extends AuthGuard { canActivate(ctx:ExecutionContext){super.canActivate(ctx); if(ctx.switchToHttp().getRequest<Req>().user?.role!=='ADMIN') throw new ForbiddenException('Только для администратора'); return true;} }

@Controller()
export class AppController {
  constructor(private readonly store:Database){}
  private get db(){return this.store.db}
  private mapListing(r:any){return {...r,pricePerNight:Number(r.price_per_night),guestsCount:r.guests_count,roomsCount:r.rooms_count,images:JSON.parse(r.images),amenities:JSON.parse(r.amenities),isAvailable:Boolean(r.is_available),createdAt:r.created_at,type:r.type};}
  @Post('auth/register') @UseGuards(AllowGuard) async register(@Body() b:SignupDto){try{const res=this.db.prepare('INSERT INTO users(email,password_hash,name,role,created_at) VALUES(?,?,?,\'USER\',?)').run(b.email.toLowerCase(),await bcrypt.hash(b.password,12),b.name.trim(),new Date().toISOString()); return this.issue(Number(res.lastInsertRowid));}catch(e:any){if(String(e.code).includes('UNIQUE')) throw new BadRequestException('Этот email уже зарегистрирован'); throw e;}}
  @Post('auth/login') @UseGuards(AllowGuard) @HttpCode(200) async login(@Body() b:SigninDto){const u=this.db.prepare('SELECT * FROM users WHERE email=?').get(b.email.toLowerCase()) as any; if(!u||!(await bcrypt.compare(b.password,u.password_hash))) throw new UnauthorizedException('Неверный email или пароль'); return this.issue(u.id);}
  private issue(id:number){const u=publicUser(this.db.prepare('SELECT * FROM users WHERE id=?').get(id));return {accessToken:jwt.sign({sub:id},secret(),{expiresIn:'2h'}),user:u};}
  @Get('auth/me') @UseGuards(AuthGuard) me(@Req() req:Req){return req.user}
  @Get('listings') @UseGuards(AllowGuard) listings(){return (this.db.prepare('SELECT * FROM listings ORDER BY id DESC').all() as any[]).map(r=>this.mapListing(r));}
  @Get('listings/:id') @UseGuards(AllowGuard) listing(@Param('id') id:string){const r=this.db.prepare('SELECT * FROM listings WHERE id=?').get(Number(id));if(!r)throw new NotFoundException('Объект не найден');return this.mapListing(r);}
  @Post('bookings/:listingId') @UseGuards(AuthGuard) createBooking(@Param('listingId') id:string,@Req() req:Req,@Body() b:BookingDto){const from=new Date(b.checkIn),to=new Date(b.checkOut);if(!Number.isFinite(+from)||!Number.isFinite(+to)||to<=from)throw new BadRequestException('Укажите корректные даты заезда и выезда');const l=this.db.prepare('SELECT * FROM listings WHERE id=? AND is_available=1').get(Number(id)) as any;if(!l)throw new NotFoundException('Объект недоступен');const collision=this.db.prepare("SELECT id FROM bookings WHERE listing_id=? AND status!='CANCELLED' AND check_in < ? AND check_out > ?").get(Number(id),b.checkOut,b.checkIn);if(collision)throw new BadRequestException('На эти даты жильё уже забронировано');const nights=Math.ceil((+to-+from)/86400000); const r=this.db.prepare("INSERT INTO bookings(user_id,listing_id,check_in,check_out,total_price,status,created_at) VALUES(?,?,?,?,?,'PENDING',?)").run(req.user!.id,Number(id),b.checkIn,b.checkOut,nights*l.price_per_night,new Date().toISOString());return this.db.prepare('SELECT * FROM bookings WHERE id=?').get(r.lastInsertRowid);}
  @Get('bookings/mine') @UseGuards(AuthGuard) myBookings(@Req() req:Req){return this.db.prepare('SELECT b.*,l.title,l.city,l.images,l.type FROM bookings b JOIN listings l ON l.id=b.listing_id WHERE b.user_id=? ORDER BY b.check_in DESC').all(req.user!.id).map((r:any)=>({...r,images:JSON.parse(r.images)}));}
  @Get('admin/bookings') @UseGuards(AuthGuard) allBookings(@Req() req:Req){if(req.user!.role!=='ADMIN')throw new ForbiddenException();return this.db.prepare('SELECT b.*,u.name AS user_name,u.email,l.title AS listing_title FROM bookings b JOIN users u ON u.id=b.user_id JOIN listings l ON l.id=b.listing_id ORDER BY b.created_at DESC').all();}
  @Post('admin/listings') @UseGuards(AuthGuard) createListing(@Req() req:Req,@Body() b:ListingDto){if(req.user!.role!=='ADMIN')throw new ForbiddenException();return this.saveListing(b);}
  @Patch('admin/listings/:id') @UseGuards(AuthGuard) updateListing(@Req() req:Req,@Param('id') id:string,@Body() b:ListingDto){if(req.user!.role!=='ADMIN')throw new ForbiddenException();if(!this.db.prepare('SELECT id FROM listings WHERE id=?').get(Number(id)))throw new NotFoundException();this.saveListing(b,Number(id));return this.listing(id);}
  private saveListing(b:ListingDto,id?:number){const v=[b.title,b.type,b.description,b.pricePerNight,b.city,b.address,b.guestsCount,b.roomsCount,JSON.stringify(b.images),JSON.stringify(b.amenities),b.isAvailable===false?0:1];if(id)this.db.prepare('UPDATE listings SET title=?,type=?,description=?,price_per_night=?,city=?,address=?,guests_count=?,rooms_count=?,images=?,amenities=?,is_available=? WHERE id=?').run(...v,id);else{const r=this.db.prepare('INSERT INTO listings(title,type,description,price_per_night,city,address,guests_count,rooms_count,images,amenities,is_available,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(...v,new Date().toISOString());return this.listing(String(r.lastInsertRowid));}return this.listing(String(id));}
  @Patch('admin/listings/:id/availability') @UseGuards(AuthGuard) toggle(@Req() req:Req,@Param('id') id:string){if(req.user!.role!=='ADMIN')throw new ForbiddenException();const r=this.db.prepare('SELECT is_available FROM listings WHERE id=?').get(Number(id)) as any;if(!r)throw new NotFoundException();this.db.prepare('UPDATE listings SET is_available=? WHERE id=?').run(r.is_available?0:1,Number(id));return this.listing(id);}
  @Delete('admin/listings/:id') @UseGuards(AuthGuard) deleteListing(@Req() req:Req,@Param('id') id:string){if(req.user!.role!=='ADMIN')throw new ForbiddenException();const r=this.db.prepare('DELETE FROM listings WHERE id=?').run(Number(id));if(!r.changes)throw new NotFoundException();return {success:true};}
  @Patch('admin/bookings/:id/status') @UseGuards(AuthGuard) setStatus(@Req() req:Req,@Param('id') id:string,@Body() b:StatusDto){if(req.user!.role!=='ADMIN')throw new ForbiddenException();const r=this.db.prepare('UPDATE bookings SET status=? WHERE id=?').run(b.status,Number(id));if(!r.changes)throw new NotFoundException();return this.db.prepare('SELECT * FROM bookings WHERE id=?').get(Number(id));}
}
