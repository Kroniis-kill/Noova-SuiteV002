import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../../../context/DataContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useSubscription } from '../../../context/SubscriptionContext';
import { useHaptic } from '../../../hooks/useHaptic';
import { useUIStore } from '../../../store/uiStore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../supabaseClient';
import {
  TrendingUp, TrendingDown, Clock,
  ShoppingCart, Layers,
  Plus, ArrowUpRight, ArrowDownRight, 
  Receipt, Bell, Eye, EyeOff, Search, MonitorPlay, Key, 
  ChevronRight, SlidersHorizontal, PiggyBank, HelpCircle, RotateCcw, UserMinus, AlertOctagon, CheckCircle2,
  RefreshCw, DollarSign, User, Briefcase, Truck, UserPlus, BarChart3, AlertTriangle, ArrowLeft, Copy,
  ClipboardList, Trash2, Calculator, Package, Store, Users, Settings, X, Box, Cloud, CloudOff, UploadCloud, MessageCircle, Pencil, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ViewState, Movement, FinancialAccount, Sale, Reseller, Provider, Client, PayableExpense } from '../../../types';
import { calculateOccupancy } from '../../../utils/inventarioUtils';

// Modals
import NotificationCenter from '../../../components/ui/NotificationCenter';
import SaleModal from '../../../components/sales/SaleModal';
import ContactoModal from '../../../components/contactos/ContactoModal';
import PayableModal from '../../../components/cuentas/PayableModal'; 
import ExpenseModal from '../../../components/accounting/ExpenseModal'; 
import ServiceFormModal from '../../../components/services/ServiceFormModal';
import Skeleton from '../../../components/ui/Skeleton';
import Modal from '../../../components/ui/Modal'; 
import OnboardingWidget from '../../../components/dashboard/OnboardingWidget'; 
import SyncIconButton from '../../../components/dashboard/SyncIconButton';
import { useSyncState } from '../../../hooks/useSyncState';
import WidgetConfigModal from '../../../components/dashboard/WidgetConfigModal';
import SubscriptionAlert from '../../../components/ui/SubscriptionAlert';
import RenewModal from '../../../components/sales/RenewModal';
import TransactionModal from '../../../components/cuentas/TransactionModal';
import MovementsModal from '../../../components/cuentas/MovementsModal';
import AccountFormModal from '../../../components/cuentas/AccountFormModal';
import ResellerModal from '../../../components/revendedores/ResellerModal';
import ProviderModal from '../../../components/providers/ProviderModal';

// Utils
import { getDaysRemaining } from '../../../utils/expiredUtils';
import { getCombinedWhatsAppTemplate, groupSalesByClientAndDate } from '../../../utils/salesUtils';
import { sendWhatsAppMessage, getLocalDateISO } from '../../../utils/contactosUtils';
import { isNativePlatform } from '../../../utils/platformUtils';
import { useOfflineSync } from '../../../hooks/useOfflineSync';

// Custom Hooks
import { useDashboardWidgets } from '../../../hooks/useDashboardWidgets';

// Components
import AccountCard from '../../../components/cuentas/AccountCard';
import ScrollFloatingActions, { ActionItem } from '../../../components/ui/ScrollFloatingActions';
import Avatar from '../../../components/ui/Avatar';
import ExpiredCard from '../../../components/expired/ExpiredCard';

const MovementDetailModal: React.FC<{ isOpen: boolean; onClose: () => void; movement: Movement | null; settings: any }> = ({ isOpen, onClose, movement, settings }) => {
    if (!movement) return null;
    const isIncome = movement.type === 'funding' || movement.type === 'transfer_in';
    const date = new Date(movement.date);
    
    const mainCurrency = settings.currency || 'USD';
    const subCurrency = settings.subCurrency || 'SEC';
    const rate = settings.exchangeRate || 1;
    
    let amountMain = 0;
    let amountSec = 0;
    const isMovMain = movement.currency === mainCurrency;
    const conversionRate = movement.exchangeRate || rate;

    if (isMovMain) {
        amountMain = movement.amount;
        amountSec = amountMain * conversionRate;
    } else {
        amountSec = movement.amount;
        amountMain = conversionRate > 0 ? amountSec / conversionRate : 0;
    }
    
    let clientName = null;
    const desc = movement.description || '';
    if (desc.includes('Venta:') || desc.includes('Renovación:')) {
        const parts = desc.split(' a ');
        if (parts.length > 1) {
            clientName = parts[parts.length - 1].trim();
        }
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Detalle Movimiento">
            <div className="pt-2 pb-4 space-y-4">
                <div className={`p-5 rounded-xl text-center border relative overflow-hidden ${isIncome ? 'bg-status-success/10 border-status-success/20' : 'bg-status-danger/10 border-status-danger/20'}`}>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${isIncome ? 'bg-status-success/20 text-status-success-soft' : 'bg-status-danger/20 text-status-danger-soft'}`}>
                        {isIncome ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
                    </div>
                    <p className="text-text-muted text-xs font-semibold uppercase tracking-wider mb-2">{isIncome ? 'Ingreso Registrado' : 'Egreso Registrado'}</p>
                    <div className="flex flex-col gap-1 items-center justify-center">
                        <p className={`text-3xl font-extrabold ${isIncome ? 'text-status-success-soft' : 'text-status-danger-soft'}`}>
                            {isIncome ? '+' : '-'}{amountMain.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} <span className="text-sm font-medium opacity-70">{mainCurrency}</span>
                        </p>
                        {subCurrency && (
                            <p className="text-sm font-medium text-text-disabled">
                                ≈ {amountSec.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} {subCurrency}
                            </p>
                        )}
                    </div>
                </div>

                <div className="bg-surface-1 border border-border-subtle rounded-xl p-5 space-y-4 shadow-sm">
                    {clientName && (
                        <div className="flex justify-between items-center border-b border-hairline pb-3">
                            <span className="text-text-disabled text-xs font-semibold uppercase flex items-center gap-1"><User size={12}/> Cliente</span>
                            <span className="text-text-primary text-sm font-bold text-right">{clientName}</span>
                        </div>
                    )}
                    <div className="space-y-1">
                        <span className="text-text-disabled text-xs font-semibold uppercase block">Concepto</span>
                        <p className="text-text-primary text-sm font-medium leading-relaxed">{movement.description || 'Sin descripción'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                            <span className="text-text-disabled text-xs font-semibold uppercase block mb-1">Fecha</span>
                            <span className="text-text-primary text-sm font-mono bg-[rgb(var(--fg-rgb))]/5 px-2 py-1 rounded-md">{date.toLocaleDateString()}</span>
                        </div>
                        <div>
                            <span className="text-text-disabled text-xs font-semibold uppercase block mb-1">Hora</span>
                            <span className="text-text-primary text-sm font-mono bg-[rgb(var(--fg-rgb))]/5 px-2 py-1 rounded-md">{date.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                        </div>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                        <span className="text-text-disabled text-xs font-semibold uppercase">Método</span>
                        <span className="text-text-primary text-xs font-semibold bg-[rgb(var(--fg-rgb))]/10 px-3 py-1 rounded-full capitalize">{movement.paymentMethod || 'Manual'}</span>
                    </div>
                </div>

                <button onClick={onClose} className="w-full py-3.5 bg-surface-1 border border-border-subtle rounded-md text-text-muted font-semibold text-xs hover:text-text-primary transition-colors active:scale-95 shadow-sm">
                    Cerrar
                </button>
            </div>
        </Modal>
    );
};

interface DashboardMobileProps {
  setView: (view: ViewState) => void;
}

const DashboardMobile: React.FC<DashboardMobileProps> = ({ setView }) => {
  const {
    sales, movements, settings, financialAccounts, accounts, services, clients,
    addClient, addPayable, isLoading, expenses, supplies, updateSettings, resellers,
    addFinancialAccount, updateFinancialAccount, deleteFinancialAccount, 
    addReseller, addProvider, executeTransaction, serviceFailures, deleteFailure
  } = useData();

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { isAdmin, subscription, accessStatus } = useSubscription();
  const haptic = useHaptic();
  const isNative = isNativePlatform();
  const { isOnline, isSyncing, pendingItems, pendingCount, processSyncQueue } = useOfflineSync();
  const { state: syncState, pendingCount: syncPending } = useSyncState();
  
  const showBalance = useUIStore(state => state.showBalance);
  const setShowBalance = useUIStore(state => state.setShowBalance);
  
  const { widgets, toggleWidget, toggleQuickAction } = useDashboardWidgets();

  const formatMoney = (amount: number) => amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const [activeTab, setActiveTab] = useState<'wallets' | 'movements'>('wallets');

  // Modals
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isPayableModalOpen, setIsPayableModalOpen] = useState(false); 
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isResellerModalOpen, setIsResellerModalOpen] = useState(false);
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);
  const [isStockFinderOpen, setIsStockFinderOpen] = useState(false); 
  const [selectedStockService, setSelectedStockService] = useState<any | null>(null);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [salesToRenew, setSalesToRenew] = useState<Sale[]>([]);
  const [isProfitDetailOpen, setIsProfitDetailOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isTransactionOpen, setIsTransactionOpen] = useState(false);
  const [transactionAccount, setTransactionAccount] = useState<FinancialAccount | null>(null);
  const [transactionMode, setTransactionMode] = useState<'fund' | 'withdraw' | 'transfer'>('fund');
  const [isMovementsModalOpen, setIsMovementsModalOpen] = useState(false);
  const [historyAccount, setHistoryAccount] = useState<FinancialAccount | null>(null);
  const [isAccountFormOpen, setIsAccountFormOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isEditingRate, setIsEditingRate] = useState(false);
  const [rateInput, setRateInput] = useState('');
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(null);
  const [selectedMovement, setSelectedMovement] = useState<Movement | null>(null);

  const salesThisMonth = useMemo(() => {
    const now = new Date();
    return sales.filter(s => {
        const d = new Date(s.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((acc, s) => acc + s.amount, 0);
  }, [sales]);

  const stockData = useMemo(() => {
    return services.map(svc => {
        const accountsWithSpace = accounts.filter(a => a.serviceId === svc.id && a.status === 'activa' && (a.maxScreens - calculateOccupancy(a)) > 0);
        const totalFree = accountsWithSpace.reduce((sum, acc) => sum + (acc.maxScreens - calculateOccupancy(acc)), 0);

        return { 
          id: svc.id, 
          name: svc.name, 
          image_url: svc.image_url,
          totalFree, 
          accounts: accountsWithSpace.map(a => ({ 
            id: a.id,
            email: a.email,
            password: a.password,
            available: a.maxScreens - calculateOccupancy(a) 
          })) 
        };
    }).sort((a, b) => b.totalFree - a.totalFree);
  }, [services, accounts]);

  const stockDataByUrgency = useMemo(() => {
    return [...stockData].sort((a, b) => a.totalFree - b.totalFree);
  }, [stockData]);

  const warningDays = settings.salesPreferences?.warningDays ?? 2;

  const expiringSalesGroups = useMemo(() => {
    const filtered = sales.filter(s => getDaysRemaining(s.expiryDate) <= warningDays);
    const groups = groupSalesByClientAndDate(filtered, clients, resellers);

    return groups.sort((a, b) => {
      const minA = Math.min(...a.renewalGroups.flatMap(g => g.sales).map(s => getDaysRemaining(s.expiryDate)));
      const minB = Math.min(...b.renewalGroups.flatMap(g => g.sales).map(s => getDaysRemaining(s.expiryDate)));
      return minA - minB;
    });
  }, [sales, clients, resellers, warningDays]);

  const expiringAccountsList = useMemo(() => {
    return accounts
      .filter(acc => acc.status !== 'inactiva' && acc.status !== 'trash' && getDaysRemaining(acc.endDate) <= warningDays)
      .sort((a, b) => getDaysRemaining(a.endDate) - getDaysRemaining(b.endDate));
  }, [accounts, warningDays]);

  const pendingFailures = useMemo(() => {
    return [...(serviceFailures || [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [serviceFailures]);

  const handleSendExpiryReminder = (salesGroup: Sale[], client: Client) => {
    const days = getDaysRemaining(salesGroup[0]?.expiryDate);
    let type: 'warning2Days' | 'warning1Day' | 'expiration' = 'warning2Days';

    if (days <= 0) type = 'expiration';
    else if (days === 1) type = 'warning1Day';

    const message = getCombinedWhatsAppTemplate(type, salesGroup, client.name, accounts, settings, 'whatsapp', false);
    sendWhatsAppMessage(client.phone || '', message);
  };

  const handleRenewFromDashboard = (salesGroup: Sale[]) => {
    setSalesToRenew(salesGroup);
    setIsRenewModalOpen(true);
  };

  const handleSaveRate = () => {
    const value = parseFloat(rateInput.replace(',', '.'));

    if (isNaN(value) || value <= 0) {
      showToast('Ingresa una tasa válida', 'error');
      return;
    }

    updateSettings({ ...settings, exchangeRate: value });
    setIsEditingRate(false);
    showToast('Tasa de cambio actualizada', 'success');
  };

  const renderedActions = (widgets.quickActions || []).map(id => {
      const config: any = {
        'sale': {
          label: 'Vender',
          icon: ShoppingCart,
          color: 'text-brand-primary group-hover:bg-brand-primary',
          onClick: () => setIsSaleModalOpen(true)
        },
        'expense': {
          label: 'Gasto',
          icon: Receipt,
          color: 'text-brand-accent group-hover:bg-brand-accent',
          onClick: () => setIsExpenseModalOpen(true)
        },
        'stock': {
          label: 'Stock',
          icon: Search,
          color: 'text-status-success group-hover:bg-status-success',
          onClick: () => {
            setSelectedStockService(null);
            setIsStockFinderOpen(true);
          }
        },
        'services': {
          label: 'Servicios',
          icon: Layers,
          color: 'text-status-info-soft group-hover:bg-status-info-soft',
          onClick: () => setIsServiceModalOpen(true)
        },
        'expired': {
          label: 'Vencidas',
          icon: AlertOctagon,
          color: 'text-status-danger-soft group-hover:bg-status-danger-soft',
          onClick: () => setView('expired')
        },
        'add_client': {
          label: 'Cliente',
          icon: UserPlus,
          color: 'text-indigo-400 group-hover:bg-indigo-400',
          onClick: () => setIsClientModalOpen(true)
        },
        'add_reseller': {
          label: 'Revendedor',
          icon: Briefcase,
          color: 'text-status-warning-soft group-hover:bg-status-warning-soft',
          onClick: () => setIsResellerModalOpen(true)
        },
        'add_provider': {
          label: 'Proveedor',
          icon: Truck,
          color: 'text-cyan-400 group-hover:bg-cyan-400',
          onClick: () => setIsProviderModalOpen(true)
        },
        'agenda': {
          label: 'Agenda',
          icon: ClipboardList,
          color: 'text-status-danger-soft group-hover:bg-status-danger-soft',
          onClick: () => setView('agenda')
        },
        'trash': {
          label: 'Papelera',
          icon: Trash2,
          color: 'text-text-disabled group-hover:bg-zinc-500',
          onClick: () => setView('trash')
        },
        'reports': {
          label: 'Reportes',
          icon: BarChart3,
          color: 'text-purple-400 group-hover:bg-purple-400',
          onClick: () => setView('reports')
        },
        'refund': {
          label: 'Reembolso',
          icon: Calculator,
          color: 'text-status-warning-soft group-hover:bg-status-warning-soft',
          onClick: () => setView('refund')
        },
        'inventory': {
          label: 'Inventario',
          icon: Package,
          color: 'text-indigo-400 group-hover:bg-indigo-400',
          onClick: () => setView('inventory')
        },
        'sales': {
          label: 'Ventas',
          icon: Store,
          color: 'text-status-success group-hover:bg-status-success',
          onClick: () => setView('sales')
        },
        'contacts': {
          label: 'Contactos',
          icon: Users,
          color: 'text-status-info-soft group-hover:bg-status-info-soft',
          onClick: () => setView('contacts')
        },
        'settings': {
          label: 'Ajustes',
          icon: Settings,
          color: 'text-text-disabled group-hover:bg-zinc-500',
          onClick: () => setView('settings')
        },
      };

      return config[id];
  }).filter(Boolean);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();

    if (hour < 12) return 'Buenos días';
    if (hour < 19) return 'Buenas tardes';

    return 'Buenas noches';
  }, []);

  const isPro = subscription && subscription.plan !== 'free';

  const logoWrapperStyle = isAdmin 
    ? "bg-gradient-to-br from-status-warning-soft to-yellow-600 shadow-[0_0_20px_rgba(251,191,36,0.6)] border border-yellow-500/50" 
    : isPro
      ? "bg-gradient-to-tr from-brand-primary to-brand-accent shadow-glow-primary-sm" 
      : "bg-gradient-to-tr from-zinc-500 to-zinc-700 border border-zinc-600 shadow-sm"; 

  const convertToMain = (amount: number, fromCurrency: string) => {
    if (!amount || isNaN(amount)) return 0;

    if (fromCurrency === settings.currency) return amount;

    const rate = settings.exchangeRate || 1;
    const strongCurrencies = ['USD', 'USDT', 'USDC', 'EUR'];
    const isMainStrong = strongCurrencies.includes(settings.currency);
    const isFromStrong = strongCurrencies.includes(fromCurrency);

    if (isMainStrong && !isFromStrong) return rate > 0 ? amount / rate : amount;
    if (!isMainStrong && isFromStrong) return amount * rate;

    return amount;
  };

  const walletStats = useMemo(() => {
    let totalMain = 0;

    financialAccounts.forEach(acc => {
      if(acc.isActive !== false) {
          totalMain += convertToMain(acc.balance, acc.currency);
      }
    });

    const rate = settings.exchangeRate || 1;
    const isMainStrong = ['USD', 'USDT', 'USDC', 'EUR'].includes(settings.currency);
    const secondaryTotal = isMainStrong ? totalMain * rate : (rate > 0 ? totalMain / rate : 0);

    return { totalMain, secondaryTotal };
  }, [financialAccounts, settings.currency, settings.exchangeRate]);

  const financeStats = useMemo(() => {
    const now = new Date();

    const isThisMonth = (d: string) => {
      const date = new Date(d);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    };

    const income = movements
        .filter(m => (m.type === 'funding' || m.type === 'transfer_in') && isThisMonth(m.date) && m.paymentMethod !== 'Venta Directa')
        .reduce((acc, m) => acc + (m.usdEquivalent || convertToMain(m.amount, m.currency)), 0) 
        + sales.filter(s => isThisMonth(s.date)).reduce((acc, s) => acc + s.amount, 0);

    const expense = movements
        .filter(m => (m.type === 'withdrawal' || m.type === 'transfer_out') && isThisMonth(m.date))
        .reduce((acc, m) => acc + (m.usdEquivalent || convertToMain(m.amount, m.currency)), 0);

    return { income, expense, profit: income - expense };
  }, [sales, movements, settings]);

  const { realMonthlyProfit, profitBreakdown, isAccountingReset } = useMemo(() => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth(); 
      const currentMonthStr = `${currentYear}-${(currentMonth + 1).toString().padStart(2, '0')}`;

      let startFilterDate: Date | null = null;

      if (settings.analyticsPreferences?.accountingStartDate) {
          const customStart = new Date(settings.analyticsPreferences.accountingStartDate);

          if (customStart.getMonth() === currentMonth && customStart.getFullYear() === currentYear) {
              startFilterDate = customStart;
          }
      }

      const isRelevant = (dateStr: string) => {
          if (!dateStr) return false;

          if (startFilterDate) return new Date(dateStr) >= startFilterDate;

          return dateStr.startsWith(currentMonthStr);
      };

      const incomeMovements = movements.filter(m => (m.type === 'funding' || m.type === 'transfer_in') && isRelevant(m.date));

      let revenue = 0;
      let totalServiceCost = 0;

      incomeMovements.forEach(m => {
          const amount = m.usdEquivalent || convertToMain(m.amount, m.currency);
          revenue += amount;

          const matchedService = services.find(s => m.description.toLowerCase().includes(s.name.toLowerCase()));

          if (matchedService) {
              let cost = (matchedService.type === 'cuenta_completa') 
                ? (matchedService.investmentPrice || (matchedService.cost * matchedService.screens)) 
                : matchedService.cost;

              totalServiceCost += cost;
          }
      });

      const grossProfit = revenue - totalServiceCost;

      const currentExpenses = expenses.filter(e => isRelevant(e.date));

      const personalExpenses = currentExpenses
          .filter(e => {
             const cat = (e.category || '').toLowerCase();
             return cat === 'personal' || cat === 'retiro' || cat === 'gastos personales';
          })
          .reduce((acc, e) => acc + e.amount, 0);

      return {
        realMonthlyProfit: grossProfit - personalExpenses,
        isAccountingReset: !!startFilterDate,
        profitBreakdown: {
          revenue,
          serviceCosts: totalServiceCost,
          grossProfit,
          personalExpenses
        }
      };
  }, [movements, services, expenses, settings.analyticsPreferences]);

  const handleResetClick = () => setIsResetConfirmOpen(true);

  const confirmResetCalculation = async () => {
     try {
         await updateSettings({
           ...settings,
           analyticsPreferences: {
             ...(settings.analyticsPreferences || {}),
             accountingStartDate: new Date().toISOString()
           }
         });

         showToast('Cálculo reiniciado', 'success');
         setIsResetConfirmOpen(false);
         setIsProfitDetailOpen(false);
     } catch (error) {
         showToast('Error', 'error');
     }
  };

  const profitStatus = useMemo(() => {
      if (realMonthlyProfit < 3) return 'loss'; 
      if (realMonthlyProfit >= 3 && realMonthlyProfit <= 5) return 'low'; 

      return 'normal'; 
  }, [realMonthlyProfit]);

  const getProfitStyle = () => {
      switch(profitStatus) {
          case 'loss':
              return 'bg-status-danger/[0.06] border border-status-danger shadow-[0_0_20px_-5px_rgba(239,68,68,0.2)]';

          case 'low':
              return 'bg-status-warning/[0.06] border border-status-warning shadow-[0_0_20px_-5px_rgba(245,158,11,0.2)]';

          default:
              return 'bg-surface-1 border border-border-subtle shadow-lg';
      }
  };

  const monthlyMovements = useMemo(() => {
      const now = new Date();

      return movements.filter(m => {
          const d = new Date(m.date);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); 
  }, [movements]);

  const toggleBalance = () => {
    haptic();
    setShowBalance(!showBalance);
  };

  const handleClientSubmit = (client: Client) => {
    addClient(client);
    showToast('Cliente registrado', 'success');
  };

  const handlePayableSubmit = (payable: PayableExpense) => {
    addPayable(payable);
    showToast('Gasto registrado', 'success');
  };

  const handleAccountFormSubmit = (data: FinancialAccount) => {
    if(editingAccount) {
      updateFinancialAccount(data);
    } else {
      addFinancialAccount(data);
    }

    setIsAccountFormOpen(false);
  };

  const handleResellerSubmit = (data: Reseller) => {
    addReseller(data);
    showToast('Socio registrado', 'success');
    setIsResellerModalOpen(false);
  };

  const handleProviderSubmit = (data: Provider) => {
    addProvider(data);
    showToast('Proveedor registrado', 'success');
    setIsProviderModalOpen(false);
  };

  const handleFund = (acc: FinancialAccount) => {
    setTransactionAccount(acc);
    setTransactionMode('fund');
    setIsTransactionOpen(true);
  };

  const handleWithdraw = (acc: FinancialAccount) => {
    setTransactionAccount(acc);
    setTransactionMode('withdraw');
    setIsTransactionOpen(true);
  };

  const handleTransfer = (acc: FinancialAccount) => {
    setTransactionAccount(acc);
    setTransactionMode('transfer');
    setIsTransactionOpen(true);
  };

  const handleHistory = (acc: FinancialAccount) => {
    setHistoryAccount(acc);
    setIsMovementsModalOpen(true);
  };

  const handleEditAccount = (acc: FinancialAccount) => {
    setEditingAccount(acc);
    setIsAccountFormOpen(true);
  };

  const handleDeleteAccount = (id: string) => {
    deleteFinancialAccount(id);
    showToast('Billetera eliminada', 'success');
  };

  const handleToggleStatus = (acc: FinancialAccount) => {
    updateFinancialAccount({...acc, isActive: !acc.isActive});
  };

  const actions: ActionItem[] = [
    {
      label: 'Nueva Venta',
      icon: ShoppingCart,
      onClick: () => setIsSaleModalOpen(true),
      color: 'bg-brand-primary'
    },
    {
      label: 'Registrar Gasto',
      icon: Receipt,
      onClick: () => setIsExpenseModalOpen(true),
      color: 'bg-brand-accent'
    },
  ];

  const sortedAccounts = [...financialAccounts].sort(
    (a, b) => (b.isActive !== false ? 1 : 0) - (a.isActive !== false ? 1 : 0)
  );

  // Estado de sincronización real para el pie de la tarjeta (antes decía "Sincronizado"
  // aunque hubiera cambios pendientes por subir).
  const syncFooter = {
    ok: { label: 'Sincronizado', dot: 'bg-brand-lime' },
    pending: { label: `${syncPending} por subir`, dot: 'bg-status-warning' },
    sync: { label: 'Sincronizando', dot: 'bg-white animate-pulse' },
    offline: { label: 'Sin conexión', dot: 'bg-status-warning' },
    error: { label: 'Error al subir', dot: 'bg-status-danger' },
  }[syncState];

  // ================= DERIVADOS DEL NUEVO DISEÑO =================
  const mainCurrency = settings.currency || 'USD';
  const subCurrency = settings.subCurrency;
  const exchangeRate = settings.exchangeRate || 0;
  const isMainStrong = ['USD', 'USDT', 'USDC', 'EUR'].includes(mainCurrency);

  const splitMoney = (n: number) => formatMoney(n).split('.');

  const [slide, setSlide] = useState(0);

  const slideKeys = [
    widgets.showSales && 'balance',
    widgets.showProfit && 'sales',
    widgets.showProfit && 'profit',
    widgets.showExchangeRate && 'rate',
  ].filter(Boolean) as string[];

  const handleCarouselScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.clientWidth > 0) setSlide(Math.round(el.scrollLeft / (el.clientWidth + 12)));
  };

  const salesMonthStats = useMemo(() => {
    const now = new Date();
    const DAYS = 12;
    const daily: number[] = Array(DAYS).fill(0);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let count = 0;

    sales.forEach(s => {
      const d = new Date(s.date);
      if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) count++;
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const diff = Math.round((today - day) / 86400000);
      if (diff >= 0 && diff < DAYS) daily[DAYS - 1 - diff] += s.amount;
    });

    return { count, daily, max: Math.max(...daily, 1) };
  }, [sales]);

  const profitMargin = profitBreakdown.revenue > 0
    ? Math.max(0, Math.min(100, (realMonthlyProfit / profitBreakdown.revenue) * 100))
    : 0;

  const profitBadge = { loss: 'Bajo', low: 'Justo', normal: 'Normal' }[profitStatus];

  const profitGradient = {
    loss: 'from-status-danger to-rose-900',
    low: 'from-status-warning to-amber-800',
    normal: 'from-brand-primary to-brand-accent',
  }[profitStatus];

  const expiringCount = useMemo(
    () => sales.filter(s => getDaysRemaining(s.expiryDate) <= warningDays).length,
    [sales, warningDays]
  );

  const soonGroups = expiringSalesGroups.slice(0, 3);

  const failureStats = useMemo(() => {
    const clientIds = new Set<string>();
    pendingFailures.forEach(f => {
      const sale = sales.find(s => s.id === f.saleId);
      if (sale) clientIds.add(sale.clientId);
    });
    return { count: pendingFailures.length, clients: clientIds.size };
  }, [pendingFailures, sales]);

  const accountSecondary = (acc: FinancialAccount) => {
    if (!exchangeRate || !subCurrency) return null;

    if (acc.currency === mainCurrency) {
      const v = isMainStrong ? acc.balance * exchangeRate : acc.balance / exchangeRate;
      return `≈ ${formatMoney(v)} ${subCurrency}`;
    }

    return `≈ ${formatMoney(convertToMain(acc.balance, acc.currency))} ${mainCurrency}`;
  };

  const stockPreview = stockDataByUrgency.slice(0, 3);
  const stockMax = Math.max(...stockData.map(s => s.totalFree), 1);

  const relativeDay = (iso: string) => {
    const d = new Date(iso);
    const n = new Date();
    const diff = Math.round(
      (new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() -
        new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000
    );
    if (diff === 0) return 'Hoy';
    if (diff === 1) return 'Ayer';
    return d.toLocaleDateString();
  };

  return (
    <div className="min-h-dvh pb-32 bg-bg font-sans text-text-primary relative overflow-x-hidden">

      <div className={`px-[var(--mobile-side-pad)] pt-safe ${isNative ? 'mt-2' : 'mt-4'} relative z-10 space-y-5`}>

          {/* ================= ENCABEZADO ================= */}
          <div className="relative flex justify-between items-center">
              <Avatar
                name={user?.name || 'Usuario'}
                image={user?.avatar}
                size={40}
                className="rounded-full shrink-0"
              />

              <h1 className="absolute left-1/2 -translate-x-1/2 text-[22px] font-black tracking-tight text-text-primary leading-none">
                  noova<span className="text-brand-accent">.</span>
              </h1>

              <div className="flex items-center gap-3">
                  <AnimatePresence>
                      <SyncIconButton />
                  </AnimatePresence>

                  <motion.button
                      aria-label="Notificaciones"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setIsNotifOpen(true)}
                      className="tap-44 w-9 h-9 flex items-center justify-center text-text-muted relative transition-colors hover:text-text-primary"
                  >
                      <Bell size={20} />

                      {expiringCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-accent text-white text-micro font-bold flex items-center justify-center">
                              {expiringCount > 9 ? '9+' : expiringCount}
                          </span>
                      )}
                  </motion.button>
              </div>
          </div>

          {/* ================= CARRUSEL SUPERIOR ================= */}
          {slideKeys.length > 0 && (
            <div>
              <div
                onScroll={handleCarouselScroll}
                style={{ scrollbarWidth: 'none' }}
                className="flex gap-3 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
              >
                {/* 1 · Balance total */}
                {widgets.showSales && (
                  <div className="snap-center shrink-0 basis-full relative overflow-hidden rounded-3xl bg-brand-gradient shadow-2xl p-5 h-[172px] text-white">
                    <svg
                      className="absolute inset-x-0 bottom-0 w-full h-20 opacity-20"
                      viewBox="0 0 360 80"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path d="M0 70 L60 52 L110 62 L170 30 L230 42 L290 18 L360 4 V80 H0Z" fill="currentColor" />
                    </svg>

                    <div className="relative flex items-center justify-between">
                      <span className="text-sm font-semibold flex items-center gap-2">
                        Balance total
                        <button
                          aria-label={showBalance ? 'Ocultar saldo' : 'Mostrar saldo'}
                          onClick={toggleBalance}
                          className="tap-44 w-6 h-6 flex items-center justify-center text-white/90"
                        >
                          {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
                        </button>
                      </span>

                      <span className="flex items-center gap-1.5 text-micro font-semibold uppercase tracking-wider text-white/70">
                        <span className={`w-1.5 h-1.5 rounded-full ${syncFooter.dot}`} />
                        {syncFooter.label}
                      </span>
                    </div>

                    <div className="relative flex items-baseline gap-2 mt-3">
                      <span className="text-lg font-semibold text-white/80">{mainCurrency}</span>

                      <span className="text-[40px] font-black tracking-tight leading-none">
                        {showBalance ? splitMoney(walletStats.totalMain)[0] : '•••••'}
                        <span className="text-2xl text-white/60">
                          .{showBalance ? splitMoney(walletStats.totalMain)[1] : '••'}
                        </span>
                      </span>
                    </div>

                    {subCurrency && (
                      <div className="relative mt-3 text-label text-white/85 space-y-0.5">
                        <p>≈ {showBalance ? formatMoney(walletStats.secondaryTotal) : '••••'} {subCurrency}</p>
                        {exchangeRate > 0 && <p>{formatMoney(exchangeRate)} {subCurrency} / {mainCurrency}</p>}
                      </div>
                    )}
                  </div>
                )}

                {/* 2 · Ventas del mes */}
                {widgets.showProfit && (
                  <div className="snap-center shrink-0 basis-full relative overflow-hidden rounded-3xl bg-gradient-to-br from-status-success to-emerald-900 p-5 h-[172px] text-white">
                    <p className="text-sm font-semibold">Ventas del mes</p>

                    <div className="flex items-baseline gap-2 mt-3">
                      <span className="text-lg font-semibold text-white/80">{mainCurrency}</span>

                      <span className="text-[40px] font-black tracking-tight leading-none">
                        {splitMoney(salesThisMonth)[0]}
                        <span className="text-2xl text-white/60">.{splitMoney(salesThisMonth)[1]}</span>
                      </span>
                    </div>

                    <p className="text-label text-white/85 mt-3">
                      {salesMonthStats.count} {salesMonthStats.count === 1 ? 'venta' : 'ventas'} este mes
                    </p>

                    <div className="absolute inset-x-5 bottom-4 h-9 flex items-end gap-1.5" aria-hidden="true">
                      {salesMonthStats.daily.map((v, i) => (
                        <span
                          key={i}
                          className={`flex-1 rounded-sm ${i === salesMonthStats.daily.length - 1 ? 'bg-white' : 'bg-white/40'}`}
                          style={{ height: `${Math.max(8, (v / salesMonthStats.max) * 100)}%` }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 3 · Ganancia real */}
                {widgets.showProfit && (
                  <div className={`snap-center shrink-0 basis-full relative overflow-hidden rounded-3xl bg-gradient-to-br ${profitGradient} p-5 h-[172px] text-white`}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">Ganancia real</p>

                      <span className="text-label font-bold px-2.5 py-0.5 rounded-full bg-white/20">
                        {profitBadge}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 mt-3">
                      <span className="text-lg font-semibold text-white/80">{mainCurrency}</span>

                      <span className="text-[40px] font-black tracking-tight leading-none">
                        {splitMoney(realMonthlyProfit)[0]}
                        <span className="text-2xl text-white/60">.{splitMoney(realMonthlyProfit)[1]}</span>
                      </span>
                    </div>

                    <p className="text-label text-white/85 mt-3">Ingresos − costos − retiros</p>

                    <div className="absolute inset-x-5 bottom-4 flex items-center gap-3 text-label font-bold">
                      <span className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                        <span className="block h-full rounded-full bg-white" style={{ width: `${profitMargin}%` }} />
                      </span>

                      Margen {Math.round(profitMargin)}%
                    </div>
                  </div>
                )}

                {/* 4 · Tasa de cambio */}
                {widgets.showExchangeRate && (
                  <div className="snap-center shrink-0 basis-full relative overflow-hidden rounded-3xl bg-surface-3 border border-border-subtle p-5 h-[172px] text-text-primary">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">Tasa de cambio</p>

                      {!isEditingRate && (
                        <button
                          aria-label="Editar tasa de cambio"
                          onClick={() => {
                            setRateInput(String(settings.exchangeRate || ''));
                            setIsEditingRate(true);
                          }}
                          className="tap-44 w-8 h-8 rounded-full bg-[rgb(var(--fg-rgb))]/10 text-text-secondary flex items-center justify-center active:scale-90"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                    </div>

                    {isEditingRate ? (
                      <div className="flex items-center gap-2 mt-4">
                        <input
                          autoFocus
                          type="number"
                          inputMode="decimal"
                          aria-label="Nueva tasa de cambio"
                          value={rateInput}
                          onChange={(e) => setRateInput(e.target.value)}
                          className="w-32 h-11 px-3 rounded-md bg-surface-sunken border border-brand-primary/30 text-lg font-bold text-text-primary outline-none focus:ring-2 focus:ring-brand-primary/40"
                        />

                        <span className="text-sm text-text-muted">{subCurrency || 'Bs'}</span>

                        <button
                          aria-label="Confirmar"
                          onClick={handleSaveRate}
                          className="tap-44 w-9 h-9 rounded-md bg-status-success/15 text-status-success-soft flex items-center justify-center active:scale-90"
                        >
                          <Check size={16} />
                        </button>

                        <button
                          aria-label="Cancelar"
                          onClick={() => setIsEditingRate(false)}
                          className="tap-44 w-9 h-9 rounded-md bg-[rgb(var(--fg-rgb))]/5 text-text-disabled flex items-center justify-center active:scale-90"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-baseline gap-2 mt-3">
                        <span className="text-lg font-semibold text-text-muted">{subCurrency || 'Bs'}</span>

                        <span className="text-[40px] font-black tracking-tight leading-none">
                          {splitMoney(exchangeRate)[0]}
                          <span className="text-2xl text-text-muted">.{splitMoney(exchangeRate)[1]}</span>
                        </span>
                      </div>
                    )}

                    <p className="text-label text-text-muted mt-3">por cada 1 {mainCurrency}</p>
                    <p className="text-label text-text-disabled mt-0.5">Toca el lápiz para actualizarla</p>
                  </div>
                )}
              </div>

              {slideKeys.length > 1 && (
                <div className="flex justify-center gap-1.5 mt-3" aria-hidden="true">
                  {slideKeys.map((k, i) => (
                    <span
                      key={k}
                      className={`h-1.5 rounded-full transition-all ${i === slide ? 'w-5 bg-brand-primary' : 'w-1.5 bg-border-strong'}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <SubscriptionAlert />
          <OnboardingWidget onNavigate={setView} />

          {/* ================= INGRESOS / GASTOS ================= */}
          {widgets.showProfit && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-1 border border-border-subtle rounded-2xl p-3.5 flex items-center gap-3 shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-status-success text-white flex items-center justify-center shrink-0">
                  <ArrowUpRight size={18} strokeWidth={2.5} />
                </div>

                <div className="min-w-0">
                  <p className="text-label text-text-muted">Ingresos</p>

                  <p className="text-sm font-bold text-status-success-soft truncate">
                    + {mainCurrency} {formatMoney(financeStats.income)}
                  </p>
                </div>
              </div>

              <div className="bg-surface-1 border border-border-subtle rounded-2xl p-3.5 flex items-center gap-3 shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-status-danger text-white flex items-center justify-center shrink-0">
                  <ArrowDownRight size={18} strokeWidth={2.5} />
                </div>

                <div className="min-w-0">
                  <p className="text-label text-text-muted">Gastos</p>

                  <p className="text-sm font-bold text-status-danger-soft truncate">
                    − {mainCurrency} {formatMoney(financeStats.expense)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================= ATAJOS RÁPIDOS ================= */}
          {widgets.showQuickActions && (
            <div className="grid grid-cols-4 gap-x-2 gap-y-4">
              <button
                onClick={() => setIsConfigModalOpen(true)}
                className="flex flex-col items-center gap-2 active:scale-95 transition-all"
              >
                <div className="w-[60px] h-[60px] rounded-[18px] bg-brand-primary/20 text-brand-primary flex items-center justify-center">
                  <SlidersHorizontal size={22} strokeWidth={2.25} />
                </div>

                <span className="text-caption font-medium text-text-primary leading-none">Editar</span>
              </button>

              {renderedActions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.onClick}
                  className="flex flex-col items-center gap-2 active:scale-95 transition-all"
                >
                  <div className="w-[60px] h-[60px] rounded-[18px] bg-surface-1 border border-border-subtle text-text-primary flex items-center justify-center">
                    <action.icon size={22} strokeWidth={2} />
                  </div>

                  <span className="text-caption font-medium text-text-secondary leading-none truncate max-w-[64px]">
                    {action.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* ================= VENCEN PRONTO ================= */}
          {widgets.showExpiringSales && soonGroups.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-2.5 px-0.5">
                <h3 className="text-[15px] font-bold text-text-primary flex items-center gap-2">
                  Vencen pronto

                  <span className="text-label font-bold px-2 py-0.5 rounded-full bg-status-warning/15 text-status-warning-soft">
                    {expiringSalesGroups.length}
                  </span>
                </h3>

                <button
                  onClick={() => setView('expired')}
                  className="text-body-sm font-semibold text-brand-primary flex items-center gap-0.5"
                >
                  Ver todas <ChevronRight size={14} />
                </button>
              </div>

              <div className="bg-surface-1 border border-border-subtle rounded-2xl divide-y divide-hairline shadow-sm overflow-hidden">
                {soonGroups.map(group => {
                  const groupSales = group.renewalGroups.flatMap(g => g.sales);
                  const days = Math.min(...groupSales.map(s => getDaysRemaining(s.expiryDate)));
                  const first = groupSales[0];

                  const serviceLabel = `${first?.serviceName || 'Servicio'} · ${first?.saleType === 'cuenta_completa' ? 'Cuenta completa' : 'Perfil'}${groupSales.length > 1 ? ` +${groupSales.length - 1}` : ''}`;

                  const pillTone = days <= 0
                    ? 'bg-status-danger/15 text-status-danger-soft'
                    : 'bg-status-warning/15 text-status-warning-soft';

                  const pillLabel = days < 0 ? `Vencida ${Math.abs(days)}d` : days === 0 ? 'Hoy' : `${days} d`;

                  return (
                    <div key={group.clientId} className="flex items-center gap-3 p-3">
                      <button
                        onClick={() => setView('expired')}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left"
                      >
                        <Avatar name={group.clientName} size={40} className="rounded-full shrink-0" />

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text-primary truncate">{group.clientName}</p>
                          <p className="text-label text-text-muted truncate">{serviceLabel}</p>
                        </div>
                      </button>

                      <span className={`text-label font-bold px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap ${pillTone}`}>
                        {pillLabel}
                      </span>

                      <button
                        aria-label={`Renovar a ${group.clientName}`}
                        onClick={() => handleRenewFromDashboard(groupSales)}
                        className="tap-44 w-10 h-10 rounded-xl bg-brand-primary/15 text-brand-primary flex items-center justify-center shrink-0 active:scale-90 transition-all"
                      >
                        <RefreshCw size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= CUENTAS EN FALLA ================= */}
          {widgets.showAgenda && failureStats.count > 0 && (
            <button
              onClick={() => setView('agenda')}
              className="w-full text-left rounded-2xl bg-status-danger/10 border border-status-danger/30 p-3.5 flex items-center gap-3 active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-status-danger/15 text-status-danger-soft flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-primary">
                  {failureStats.count} {failureStats.count === 1 ? 'cuenta en falla' : 'cuentas en falla'}
                </p>

                <p className="text-label text-status-danger-soft">
                  {failureStats.clients === 1 ? 'Afecta a 1 cliente' : `Afectan a ${failureStats.clients} clientes`}
                </p>
              </div>

              <span className="text-body-sm font-bold text-status-danger-soft shrink-0">Agenda</span>
            </button>
          )}

          {/* ================= MIS CUENTAS ================= */}
          {widgets.showSales && sortedAccounts.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-2.5 px-0.5">
                <h3 className="text-[15px] font-bold text-text-primary">Mis cuentas</h3>

                <button
                  onClick={() => {
                    haptic('nav');
                    setView('accounts');
                  }}
                  className="text-body-sm font-semibold text-brand-primary flex items-center gap-0.5"
                >
                  Ver todas <ChevronRight size={14} />
                </button>
              </div>

              <div
                style={{ scrollbarWidth: 'none' }}
                className="flex gap-3 overflow-x-auto snap-x [&::-webkit-scrollbar]:hidden -mx-[var(--mobile-side-pad)] px-[var(--mobile-side-pad)]"
              >
                {sortedAccounts.map(acc => (
                  <div
                    key={acc.id}
                    className={`snap-start shrink-0 w-[calc(50%-6px)] min-w-[150px] bg-surface-1 border border-border-subtle rounded-2xl p-3.5 shadow-sm ${acc.isActive === false ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <Avatar name={acc.name} size={26} className="rounded-full shrink-0" />
                      <p className="text-body-sm font-semibold text-text-primary truncate">{acc.name}</p>
                    </div>

                    <p className="text-xl font-black text-text-primary mt-2.5 tracking-tight truncate">
                      {showBalance ? `${acc.currency === mainCurrency ? mainCurrency : acc.currency} ${formatMoney(acc.balance)}` : '••••••'}
                    </p>

                    <p className="text-label text-text-muted truncate">
                      {showBalance ? accountSecondary(acc) ?? '\u00A0' : '\u00A0'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vencimientos · Cuentas */}
          {widgets.showExpiringAccounts && expiringAccountsList.length > 0 && (
            <div>
              <div className="flex justify-between items-center px-1 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-status-warning/15 text-status-warning-soft flex items-center justify-center">
                    <AlertOctagon size={14} />
                  </div>

                  <h3 className="text-sm font-bold text-text-primary tracking-tight">
                    Vencimientos · Cuentas
                  </h3>

                  <span className="text-micro font-bold px-1.5 py-0.5 rounded-full bg-status-warning/15 text-status-warning-soft">
                    {expiringAccountsList.length}
                  </span>
                </div>

                <button
                  onClick={() => setView('expired')}
                  className="text-tiny font-bold uppercase tracking-[0.12em] text-brand-primary hover:text-text-primary transition-colors flex items-center gap-1"
                >
                  Ver todos <ChevronRight size={12} />
                </button>
              </div>

              <div className="space-y-2 max-h-[320px] overflow-y-auto custom-scrollbar pr-0.5">
                {expiringAccountsList.map(acc => {
                  const days = getDaysRemaining(acc.endDate);
                  const isExpired = days < 0;
                  const service = services.find(s => s.id === acc.serviceId);

                  return (
                    <div
                      key={acc.id}
                      onClick={() => setView('expired')}
                      className="bg-surface-1 border border-border-subtle rounded-xl p-3 flex items-center gap-3 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${isExpired ? 'bg-status-danger/10 text-status-danger-soft' : 'bg-status-warning/10 text-status-warning-soft'}`}>
                        {service?.image_url ? (
                          <img
                            src={service.image_url}
                            alt={service.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <AlertOctagon size={15} />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          {service?.name || 'Servicio'}
                        </p>

                        <p className="text-tiny text-text-disabled truncate">
                          {acc.email}
                        </p>
                      </div>

                      <span className={`text-micro font-bold px-2 py-0.5 rounded uppercase tracking-wide shrink-0 ${isExpired ? 'bg-status-danger/10 text-status-danger-soft' : 'bg-status-warning/10 text-status-warning-soft'}`}>
                        {isExpired
                          ? `Vencida ${Math.abs(days)}d`
                          : days === 0
                            ? 'Hoy'
                            : `${days}d`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= STOCK DISPONIBLE ================= */}
          {widgets.showStock && stockPreview.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-2.5 px-0.5">
                <h3 className="text-[15px] font-bold text-text-primary">Stock disponible</h3>

                <button
                  onClick={() => {
                    setSelectedStockService(null);
                    setIsStockFinderOpen(true);
                  }}
                  className="text-body-sm font-semibold text-brand-primary flex items-center gap-0.5"
                >
                  Consultar <ChevronRight size={14} />
                </button>
              </div>

              <div className="bg-surface-1 border border-border-subtle rounded-2xl p-4 space-y-4 shadow-sm">
                {stockPreview.map(svc => {
                  const isOut = svc.totalFree === 0;
                  const isLow = !isOut && svc.totalFree <= 2;

                  const textTone = isOut
                    ? 'text-status-danger-soft'
                    : isLow
                      ? 'text-status-warning-soft'
                      : 'text-status-success-soft';

                  const barTone = isOut
                    ? 'bg-status-danger'
                    : isLow
                      ? 'bg-status-warning'
                      : 'bg-status-success';

                  return (
                    <button
                      key={svc.id}
                      onClick={() => setSelectedStockService(svc)}
                      className="block w-full text-left active:opacity-70 transition-opacity"
                    >
                      <div className="flex justify-between items-center text-sm font-semibold text-text-primary">
                        <span className="truncate">{svc.name}</span>

                        <span className={`${textTone} shrink-0 ml-2`}>
                          {isOut ? 'Sin stock' : `${svc.totalFree} ${svc.totalFree === 1 ? 'cupo' : 'cupos'}`}
                        </span>
                      </div>

                      <div className="h-1.5 rounded-full bg-[rgb(var(--fg-rgb))]/10 mt-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barTone}`}
                          style={{ width: `${isOut ? 0 : Math.max(6, (svc.totalFree / stockMax) * 100)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= ÚLTIMOS MOVIMIENTOS ================= */}
          {widgets.showMovements && (
            <div className="pb-10">
              <div className="flex justify-between items-center mb-2.5 px-0.5">
                <h3 className="text-[15px] font-bold text-text-primary">Últimos movimientos</h3>

                <button
                  onClick={() => {
                    haptic('nav');
                    setView('accounts');
                  }}
                  className="text-body-sm font-semibold text-brand-primary flex items-center gap-0.5"
                >
                  Ver todos <ChevronRight size={14} />
                </button>
              </div>

              <div className="bg-surface-1 border border-border-subtle rounded-2xl divide-y divide-hairline shadow-sm overflow-hidden">
                {monthlyMovements.slice(0, 3).map(mov => {
                  const isIncome = mov.type === 'funding' || mov.type === 'transfer_in';

                  return (
                    <button
                      key={mov.id}
                      onClick={() => setSelectedMovement(mov)}
                      className="w-full flex items-center gap-3 p-3.5 text-left active:bg-[rgb(var(--fg-rgb))]/5 transition-colors"
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isIncome ? 'bg-status-success/15 text-status-success-soft' : 'bg-status-danger/15 text-status-danger-soft'}`}>
                        {isIncome ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-text-primary truncate">
                          {mov.description || 'Movimiento'}
                        </p>

                        <p className="text-label text-text-muted truncate">
                          {relativeDay(mov.date)} · {mov.paymentMethod || 'Manual'}
                        </p>
                      </div>

                      <span className={`text-sm font-bold shrink-0 ${isIncome ? 'text-status-success-soft' : 'text-status-danger-soft'}`}>
                        {isIncome ? '+' : '−'}{formatMoney(mov.amount)}
                      </span>
                    </button>
                  );
                })}

                {monthlyMovements.length === 0 && (
                  <div className="py-12 text-center text-text-disabled text-xs">
                    No hay movimientos este mes.
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            onClick={() => setView('personalize_home')}
            className="w-full py-3 rounded-xl border border-dashed border-border-strong text-text-disabled hover:text-text-primary hover:border-brand-primary/40 transition-all flex items-center justify-center gap-2 text-caption font-semibold uppercase tracking-wide"
          >
            <Plus size={14} /> Agregar widgets
          </button>
      </div>

      <ScrollFloatingActions actions={actions} />

      <SaleModal
        isOpen={isSaleModalOpen}
        onClose={() => setIsSaleModalOpen(false)}
        initialData={null}
      />

      <RenewModal
        isOpen={isRenewModalOpen}
        onClose={() => setIsRenewModalOpen(false)}
        salesToRenew={salesToRenew}
      />

      <ContactoModal
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        onSubmit={handleClientSubmit}
      />

      <PayableModal
        isOpen={isPayableModalOpen}
        onClose={() => setIsPayableModalOpen(false)}
        onSubmit={handlePayableSubmit}
      />

      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
      />

      <ServiceFormModal
        isOpen={isServiceModalOpen}
        onClose={() => setIsServiceModalOpen(false)}
        initialData={null}
      />

      <WidgetConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        widgets={widgets}
        toggleWidget={toggleWidget}
        toggleQuickAction={toggleQuickAction}
      />

      <ResellerModal
        isOpen={isResellerModalOpen}
        onClose={() => setIsResellerModalOpen(false)}
        onSubmit={handleResellerSubmit}
      />

      <ProviderModal
        isOpen={isProviderModalOpen}
        onClose={() => setIsProviderModalOpen(false)}
        onSubmit={handleProviderSubmit}
      />

      <TransactionModal
        isOpen={isTransactionOpen}
        onClose={() => setIsTransactionOpen(false)}
        account={transactionAccount}
        mode={transactionMode}
      />

      <MovementsModal
        isOpen={isMovementsModalOpen}
        onClose={() => setIsMovementsModalOpen(false)}
        account={historyAccount}
      />

      <AccountFormModal
        isOpen={isAccountFormOpen}
        onClose={() => setIsAccountFormOpen(false)}
        onSubmit={handleAccountFormSubmit}
        initialData={editingAccount}
      />

      <MovementDetailModal
        isOpen={!!selectedMovement}
        onClose={() => setSelectedMovement(null)}
        movement={selectedMovement}
        settings={settings}
      />

      {/* MODAL BUSCADOR DE STOCK */}
      <Modal
        isOpen={isStockFinderOpen}
        onClose={() => setIsStockFinderOpen(false)}
        title="Consulta de Stock"
      >
         <div className="flex flex-col gap-3 pt-1">

            <div className="relative mb-2">
               <Search
                 className="absolute left-4 top-1/2 -translate-y-1/2 text-text-disabled"
                 size={16}
               />

               <input aria-label="Filtrar por plataforma..."
                 placeholder="Filtrar por plataforma..."
                 className="w-full bg-surface-3 border border-hairline rounded-md pl-11 pr-4 py-3 text-sm text-text-primary outline-none"
               />
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
               {stockData.map(s => (
                  <button 
                     key={s.id} 
                     onClick={() => setSelectedStockService(s)}
                     className="w-full p-4 rounded-xl bg-surface-1 border border-hairline flex justify-between items-center hover:border-status-success/40 transition-all active:scale-[0.98]"
                  >
                     <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-md bg-status-success/10 flex items-center justify-center text-status-success-soft border border-status-success/20">
                          <Layers size={20} />
                        </div>

                        <span className="text-sm font-bold text-text-primary">
                          {s.name}
                        </span>
                     </div>

                     <div className="text-right">
                        <span className="text-lg font-black text-status-success-soft block leading-none">
                          {s.totalFree}
                        </span>

                        <span className="text-nano text-text-faint font-semibold uppercase tracking-widest">
                          Cupos Libres
                        </span>
                     </div>
                  </button>
               ))}

               {stockData.length === 0 && (
                  <div className="py-20 text-center opacity-30">
                     <Box size={40} className="mx-auto mb-2" />
                     <p className="text-xs">
                       Sin stock disponible actualmente.
                     </p>
                  </div>
               )}
            </div>
         </div>
      </Modal>

      {/* MODAL DETALLE DE CUENTAS POR SERVICIO SELECCIONADO */}
      <Modal
        isOpen={!!selectedStockService}
        onClose={() => setSelectedStockService(null)}
        title={`Stock: ${selectedStockService?.name}`}
      >
          <div className="space-y-3 pt-1">

              <p className="text-tiny font-semibold text-text-disabled uppercase tracking-widest mb-2 ml-1">
                Cuentas con cupo libre
              </p>

              <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                  {selectedStockService?.accounts.map((acc: any) => (
                      <div
                        key={acc.id}
                        className="bg-surface-3 border border-hairline p-4 rounded-xl flex justify-between items-center group relative overflow-hidden"
                      >
                          <div className="min-w-0 pr-2">
                              <p className="text-xs font-semibold text-text-primary truncate">
                                {acc.email}
                              </p>

                              <div className="flex items-center gap-2 mt-1">
                                 <Key size={10} className="text-text-faint" />

                                 <p className="text-tiny text-text-disabled font-mono group-hover:text-text-secondary">
                                   {acc.password}
                                 </p>
                              </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right">
                                  <span className="text-base font-black text-status-success-soft leading-none">
                                    {acc.available}
                                  </span>

                                  <p className="text-nano text-text-faint font-bold uppercase text-right">
                                    Cupos
                                  </p>
                              </div>

                              <button aria-label="Copiar" 
                                 onClick={() => {
                                   navigator.clipboard.writeText(`📧 ${acc.email}\n🔑 ${acc.password}`);
                                   showToast('Credenciales copiadas', 'success');
                                 }} 
                                 className="tap-44 w-8 h-8 flex items-center justify-center bg-[rgb(var(--fg-rgb))]/5 hover:bg-[rgb(var(--fg-rgb))]/10 rounded-lg text-text-disabled hover:text-text-primary transition-all active:scale-90"
                              >
                                 <Copy size={14}/>
                              </button>
                          </div>
                      </div>
                  ))}
              </div>

              <button
                onClick={() => setSelectedStockService(null)}
                className="w-full py-4 text-text-disabled text-xs font-semibold uppercase tracking-widest mt-2 active:text-text-primary flex items-center justify-center gap-2"
              >
                  <ArrowLeft size={14} /> Volver a la lista
              </button>
          </div>
      </Modal>

      <NotificationCenter 
         isOpen={isNotifOpen} 
         onClose={() => setIsNotifOpen(false)} 
         onNavigate={(view) => {
            setIsNotifOpen(false);
            setView(view);
         }} 
      />

    </div>
  );
};

export default DashboardMobile;
