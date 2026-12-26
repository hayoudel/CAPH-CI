import { Module } from "@nestjs/common";
import { PublicitesModule } from "../publicites/publicites.module";
import { UploadsModule } from "../uploads/uploads.module";
import { PublicController } from "./public.controller";
import { PublicService } from "./public.service";

@Module({
    imports: [UploadsModule, PublicitesModule],
    controllers: [PublicController],
    providers: [PublicService],
})
export class PublicModule {}
