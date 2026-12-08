import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ReferencesModule } from "../references/references.module";
import { MemberCommunicationsController } from "./member-communications.controller";
import { MemberCommunicationsService } from "./member-communications.service";
import { MemberOrganizationController } from "./member-organization.controller";
import { MemberOrganizationService } from "./member-organization.service";
import { MemberProposalsController } from "./member-proposals.controller";
import { MemberProposalsService } from "./member-proposals.service";
import { MemberReportsController } from "./member-reports.controller";
import { MemberReportsService } from "./member-reports.service";
import { MemberResourcesController } from "./member-resources.controller";
import { MemberResourcesService } from "./member-resources.service";

/**
 * Espace membres (/api/member/...) : comptes rattachés à un adhérent
 * (Représentant habilité, Secrétaire général, Trésorier, adhérent personne physique).
 */
@Module({
    imports: [AuthModule, ReferencesModule],
    controllers: [
        MemberOrganizationController,
        MemberProposalsController,
        MemberResourcesController,
        MemberReportsController,
        MemberCommunicationsController,
    ],
    providers: [MemberOrganizationService, MemberProposalsService, MemberResourcesService, MemberReportsService, MemberCommunicationsService],
})
export class MemberModule {}
