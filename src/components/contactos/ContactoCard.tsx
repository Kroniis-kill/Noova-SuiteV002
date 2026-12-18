import React from 'react';
import { Client } from '../../types';
import { Layers, MessageCircle, Phone, Ban, AlertTriangle, Star, Zap, Clock, History } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { sendWhatsAppMessage, getClientTags } from '../../utils/contactosUtils'; 
import Avatar from '../ui/Avatar';
import Card from '../ui/Card';

interface ContactoCardProps {
  client: Client;
  onClick: (client: Client) => void;
  onHistoryClick?: (client: Client) => void;
  isActive?: boolean;
}

const ContactoCard: React.FC<ContactoCardProps> = React.memo(({ client, onClick, onHistoryClick, isActive }) => {
  const { resellers } = useData();
  const reseller = client.resellerId ? resellers.find(r => r.id === client.resellerId) : null;

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    sendWhatsAppMessage(client.phone ?? '', ''); 
  };

  const handleHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onHistoryClick) onHistoryClick(client);
  };

  const displayTags = getClientTags(client, client.activeServices);

  const getTagBadge = (tag: string) => {
      switch(tag) {
          case 'VIP': return <span key={tag} className="text-micro bg-status-warning/10 text-status-warning-soft border border-status-warning/20 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold uppercase"><Star size={8} className="fill-status-warning-soft" /> VIP</span>;
          case 'Problemático': return <span key={tag} className="text-micro bg-status-expiring/10 text-status-expiring border border-status-expiring/20 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold uppercase"><AlertTriangle size={8} /> Prob.</span>;
          case 'Nuevo': return <span key={tag} className="text-micro bg-status-info/10 text-status-info-soft border border-status-info/20 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold uppercase"><Zap size={8} /> Nuevo</span>;
          case 'Frecuente': return <span key={tag} className="text-micro bg-status-success/10 text-status-success-soft border border-status-success/20 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold uppercase"><Clock size={8} /> Frec.</span>;
          default: return null;
      }
  };

  return (
    <Card
      as="div"
      variant="bare"
      radius="xl"
      pad="md"
      onClick={() => onClick(client)}
      className={`
        group relative w-full border shadow-elev-sm transition-all duration-150 ease-out-soft cursor-pointer
        ${isActive
          ? 'bg-brand-primary/10 border-brand-primary/50 shadow-glow-primary-sm'
          : client.isBlocked
            ? 'bg-status-danger/5 border-status-danger/30 hover:bg-status-danger/10'
            : 'bg-surface-1 border-border-subtle hover:bg-surface-2 hover:border-border-strong'
        }
      `}
    >
      {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-primary" />}
      {client.isBlocked && <div className="absolute left-0 top-0 bottom-0 w-1 bg-status-danger" />}

      <div className="flex items-center gap-4 relative z-10">
         <div className="relative shrink-0">
            <Avatar name={client.name} size={48} className={`rounded-full shadow-lg border ${client.isBlocked ? 'border-status-danger/30' : 'border-border-subtle'}`} />
            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-[3px] ${isActive ? 'border-surface-zinc' : 'border-surface-1'} flex items-center justify-center bg-surface-1`}>
               {client.isBlocked ? (<div className="w-full h-full rounded-full bg-status-danger flex items-center justify-center"><Ban size={8} className="text-on-brand" /></div>) : (<div className={`w-2 h-2 rounded-full ${client.activeServices > 0 ? 'bg-status-success shadow-dot-success-sm' : 'bg-border-strong'}`} />)}
            </div>
         </div>
         
         <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
                <div className="flex flex-col gap-1 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-body font-bold truncate leading-tight ${isActive ? 'text-text-primary' : client.isBlocked ? 'text-status-danger-soft' : 'text-text-secondary group-hover:text-text-primary'}`}>
                           {client.name}
                        </h3>
                        {displayTags.length > 0 && (<div className="flex flex-wrap gap-1">{displayTags.map(tag => getTagBadge(tag))}</div>)}
                        {client.isBlocked && <span className="text-micro bg-status-danger text-on-brand px-1.5 py-0.5 rounded font-bold uppercase">Bloqueado</span>}
                    </div>
                </div>

                {client.activeServices > 0 && (<span className="flex items-center gap-1 text-micro font-bold text-status-success-soft bg-status-success/10 px-1.5 py-0.5 rounded border border-status-success/20 whitespace-nowrap ml-2"><Layers size={8} /> {client.activeServices}</span>)}
            </div>
            
            <div className="flex items-center gap-3 mt-1.5">
               <span className="text-caption text-text-disabled font-mono flex items-center gap-1 truncate"><Phone size={10} /> {client.phone}</span>
               {reseller && (<span className="text-micro text-status-warning bg-status-warning/10 px-1.5 rounded border border-status-warning/20 truncate max-w-[80px]">{reseller.name}</span>)}
            </div>
         </div>

         <div className="flex gap-2 shrink-0">
            {onHistoryClick && (
                <button 
                onClick={handleHistory}
                className={`tap-44 
                    w-8 h-8 rounded-sm flex items-center justify-center transition-all bg-tint/5 text-text-disabled hover:text-brand-primary hover:bg-brand-primary/10 border border-border-subtle
                `}
                title="Historial de compras"
                >
                <History size={14} />
                </button>
            )}
            <button aria-label="Enviar por WhatsApp" 
                onClick={handleWhatsApp}
                className={`tap-44 
                    w-8 h-8 rounded-sm flex items-center justify-center transition-all shrink-0
                    ${isActive 
                        ? 'bg-brand-whatsapp text-on-bright shadow-lg hover:brightness-110' 
                        : 'bg-tint/5 text-text-disabled hover:text-brand-whatsapp hover:bg-brand-whatsapp/10 border border-border-subtle'
                    }
                `}
            >
                <MessageCircle size={14} />
            </button>
         </div>
      </div>
    </Card>
  );
});

export default ContactoCard;