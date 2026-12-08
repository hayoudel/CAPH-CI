import { Module } from "@nestjs/common";
import { OphController } from "./oph.controller";
import { OphService } from "./oph.service";

@Module({
    controllers: [OphController],
    providers: [OphService],
})
export class OphModule {}
