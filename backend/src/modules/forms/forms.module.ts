import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ReferencesModule } from "../references/references.module";
import { FormRequestsController } from "./form-requests.controller";
import { FormRequestsService } from "./form-requests.service";
import { MembershipsController } from "./memberships.controller";
import { MembershipsService } from "./memberships.service";
import { PublicMembershipsController } from "./public-memberships.controller";
import { PublicMembershipsService } from "./public-memberships.service";
import { PublicPartnershipsController } from "./public-partnerships.controller";
import { PublicPartnershipsService } from "./public-partnerships.service";

@Module({
    imports: [AuthModule, ReferencesModule],
    controllers: [MembershipsController, FormRequestsController, PublicMembershipsController, PublicPartnershipsController],
    providers: [FormRequestsService, MembershipsService, PublicMembershipsService, PublicPartnershipsService],
})
export class FormsModule {}
