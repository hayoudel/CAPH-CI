import { Module } from "@nestjs/common";
import { PublicitesController } from "./publicites.controller";
import { PublicitesService } from "./publicites.service";

@Module({
    controllers: [PublicitesController],
    providers: [PublicitesService],
    exports: [PublicitesService],
})
export class PublicitesModule {}
