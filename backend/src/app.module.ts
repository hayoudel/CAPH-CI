import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { MailModule } from "./mail/mail.module";
import { ActivityLogModule } from "./modules/activity-log/activity-log.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CommunicationsModule } from "./modules/communications/communications.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { DelegationsModule } from "./modules/delegations/delegations.module";
import { DocumentsModule } from "./modules/documents/documents.module";
import { EventsModule } from "./modules/events/events.module";
import { FormsModule } from "./modules/forms/forms.module";
import { IndicatorsModule } from "./modules/indicators/indicators.module";
import { MediaLibraryModule } from "./modules/media-library/media-library.module";
import { MemberModule } from "./modules/member/member.module";
import { NewsModule } from "./modules/news/news.module";
import { PublicitesModule } from "./modules/publicites/publicites.module";
import { OphModule } from "./modules/oph/oph.module";
import { OpportunitiesModule } from "./modules/opportunities/opportunities.module";
import { PartnersModule } from "./modules/partners/partners.module";
import { CabinetModule } from "./modules/cabinet/cabinet.module";
import { ProjectsModule } from "./modules/projects/projects.module";
import { PublicModule } from "./modules/public/public.module";
import { ReferencesModule } from "./modules/references/references.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { UploadsModule } from "./modules/uploads/uploads.module";
import { UsersModule } from "./modules/users/users.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        // Limite générale : 120 requêtes par minute et par IP (plus stricte sur /auth).
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
        PrismaModule,
        MailModule,
        ActivityLogModule,
        AuthModule,
        CommunicationsModule,
        DashboardModule,
        DelegationsModule,
        DocumentsModule,
        EventsModule,
        FormsModule,
        IndicatorsModule,
        MediaLibraryModule,
        MemberModule,
        NewsModule,
        PublicitesModule,
        OphModule,
        OpportunitiesModule,
        PartnersModule,
        CabinetModule,
        ProjectsModule,
        PublicModule,
        ReferencesModule,
        ReportsModule,
        SettingsModule,
        UploadsModule,
        UsersModule,
    ],
    providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
