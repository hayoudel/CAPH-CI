import { useNavigation, PageName } from '../context/NavigationContext';
import {
  MapPin,
  Phone,
  Mail,
  
} from 'lucide-react';


import {
  FaFacebook,
  FaLinkedin,
  FaYoutube,
  FaWhatsapp,
  FaXTwitter,
} from 'react-icons/fa6';
import { useSiteInfo } from '../hooks/queries';

const navCol: { label: string; page: PageName }[] = [
  { label: 'Accueil', page: 'home' },
  { label: 'La CAPH-CI', page: 'about' },
  { label: 'Nos actions', page: 'actions' },
  { label: 'Projets', page: 'projects' },
  { label: 'Transparence & Impact', page: 'transparency' },
  { label: 'Délégations', page: 'delegations' },
  { label: 'Actualités', page: 'news' },
  { label: 'Agenda', page: 'agenda' },
  { label: 'Opportunités', page: 'opportunities' },
  { label: 'Partenaire', page: 'partnerPage' },
  { label: 'Médiathèque', page: 'media' },
  { label: 'Ressources', page: 'resources' },
  { label: 'Contact', page: 'contact' },
];

const participerCol: { label: string; page: PageName }[] = [
  { label: 'Adhérer à la CAPH-CI', page: 'adhesion' },
  { label: 'Devenir partenaire', page: 'partner' },
  { label: 'Faire un don', page: 'donate' },
  { label: 'Annuaire des OPH', page: 'oph' },
  { label: 'Médiathèque', page: 'media' },
  { label: 'Délégations', page: 'delegations' },
  { label: 'Cabinet de Conseil', page: 'cabinet' },
];

export default function Footer() {
  const { navigate } = useNavigation();
  const { data: siteInfo } = useSiteInfo();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-white" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 pt-14 pb-8">
     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.8fr_1.2fr] gap-x-8 gap-y-10 mb-12 items-start">
   {/* Brand */}
<div>
  <div className="flex items-center gap-2.5 mb-4">
    <img
      src={siteInfo?.logoUrl || '/logo-caph-ci.png'}
      alt={`Logo ${siteInfo?.sigle || 'CAPH-CI'}`}
      className="w-16 h-14 object-contain flex-shrink-0"
    />

    <div>
      <div className="font-bold text-white font-display">
        {siteInfo?.sigle || 'CAPH-CI'}
      </div>

      <div className="text-xs text-slate-400">
        {siteInfo?.nom || 'Coordination des Associations de Personnes Handicapées'}
      </div>
    </div>
  </div>

  <p className="text-slate-400 text-sm leading-relaxed mb-5">
    {siteInfo?.slogan ||
      "Promouvoir les droits et l'inclusion des personnes handicapées en Côte d'Ivoire"}
  </p>
</div>

          {/* Navigation */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider font-display text-center">
              Navigation
            </h3>
            <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
              {navCol.map(item => (
                <li key={item.page}>
                  <button onClick={() => navigate(item.page)} className="text-slate-400 hover:text-blue-400 transition-colors text-sm text-left cursor-pointer">
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Participer */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider font-display">Participer</h3>
            <ul className="space-y-2">
              {participerCol.map(item => (
                <li key={item.label}>
                  <button onClick={() => navigate(item.page)} className="text-slate-400 hover:text-blue-400 transition-colors text-sm text-left cursor-pointer">
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

    {/* Contact */}

<div>
  <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider font-display">
    Contact
  </h3>

  <ul className="space-y-3 text-sm text-slate-400">

    {siteInfo?.adresse && (
      <li className="flex gap-2">
        <MapPin size={17} className="text-blue-400 mt-0.5 flex-shrink-0" />
        <span>{siteInfo.adresse}</span>
      </li>
    )}

    {siteInfo?.telephone && (
      <li className="flex gap-2">
        <Phone size={17} className="text-blue-400 mt-0.5 flex-shrink-0" />
        <a href={`tel:${siteInfo.telephone}`} className="hover:text-blue-400">
          {siteInfo.telephone}
        </a>
      </li>
    )}

    {siteInfo?.email && (
      <li className="flex gap-2">
        <Mail size={17} className="text-blue-400 mt-0.5 flex-shrink-0" />
        <a href={`mailto:${siteInfo.email}`} className="hover:text-blue-400">
          {siteInfo.email}
        </a>
      </li>
    )}

  </ul>

{/* Réseaux sociaux */}
<div className="flex flex-wrap items-center gap-4 mt-5">

  {siteInfo?.facebook && (
    <a href={siteInfo.facebook} target="_blank" rel="noopener noreferrer"
      aria-label="Facebook" className="hover:text-blue-400 transition-colors">
      <FaFacebook size={22} />
    </a>
  )}

  {siteInfo?.linkedin && (
    <a href={siteInfo.linkedin} target="_blank" rel="noopener noreferrer"
      aria-label="LinkedIn" className="hover:text-blue-400 transition-colors">
      <FaLinkedin size={22} />
    </a>
  )}

  {siteInfo?.youtube && (
    <a href={siteInfo.youtube} target="_blank" rel="noopener noreferrer"
      aria-label="YouTube" className="hover:text-red-500 transition-colors">
      <FaYoutube size={22} />
    </a>
  )}

  {siteInfo?.twitter && (
    <a href={siteInfo.twitter} target="_blank" rel="noopener noreferrer"
      aria-label="X" className="hover:text-blue-400 transition-colors">
      <FaXTwitter size={22} />
    </a>
  )}

  {siteInfo?.whatsapp && (
    <a
      href={`https://wa.me/${siteInfo.whatsapp.replace(/\D/g, '')}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      className="hover:text-green-500 transition-colors"
    >
      <FaWhatsapp size={22} />
    </a>
  )}

</div>

  <div className="mt-6">
    <button
      onClick={() => navigate('donate')}
      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 transition-colors text-sm font-semibold text-white text-center"
    >
      Faire un don
    </button>
  </div>
</div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-slate-500 text-xs text-center sm:text-left">
            © {year} CAPH-CI — Tous droits réservés. Côte d'Ivoire.
          </p>
          <div className="flex gap-4 text-xs">
            <button className="text-slate-500 hover:text-slate-300 transition-colors">Mentions légales</button>
            <button className="text-slate-500 hover:text-slate-300 transition-colors">Confidentialité</button>
            <button className="text-slate-500 hover:text-slate-300 transition-colors">Accessibilité</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
