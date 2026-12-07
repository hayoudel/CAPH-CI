import { Global, Module } from "@nestjs/common";
import { DomainsController } from "./domains.controller";
import { ReferencesController } from "./references.controller";
import { ReferencesService } from "./references.service";

@Global()
@Module({
    controllers: [ReferencesController, DomainsController],
    providers: [ReferencesService],
    exports: [ReferencesService],
})
export class ReferencesModule {}
