import { Module } from "@nestjs/common";
import { UploadsModule } from "../uploads/uploads.module";
import { PublicController } from "./public.controller";
import { PublicService } from "./public.service";

@Module({
    imports: [UploadsModule],
    controllers: [PublicController],
    providers: [PublicService],
})
export class PublicModule {}
