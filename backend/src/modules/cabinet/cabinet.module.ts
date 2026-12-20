import { Module } from "@nestjs/common";
import { CabinetController } from "./cabinet.controller";
import { CabinetService } from "./cabinet.service";
import { PublicCabinetController } from "./public-cabinet.controller";

@Module({
    controllers: [CabinetController, PublicCabinetController],
    providers: [CabinetService],
    exports: [CabinetService],
})
export class CabinetModule {}
