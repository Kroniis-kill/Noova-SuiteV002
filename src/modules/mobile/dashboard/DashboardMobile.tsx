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

  // ================= DERIVADOS PARA EL DISEÑO DEL MOCKUP =================
  const mainCurrency = settings.currency || 'USD';
  const subCurrency = settings.subCurrency;
  const exchangeRate = settings.exchangeRate || 0;
  const isMainStrong = ['USD', 'USDT', 'USDC', 'EUR'].includes(mainCurrency);

  // Formato "1.248,50" (igual al mockup)
  const fmtEs = (n: number) =>
    (n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const splitEs = (n: number) => fmtEs(n).split(',');

  const initials = (name: string) =>
    (name || '?').trim().split(/\s+/).slice(0, 2).map(w => (w[0] || '').toUpperCase()).join('');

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
    if (!exchangeRate || !subCurrency) return '\u00A0';

    if (acc.currency === mainCurrency) {
      const v = isMainStrong ? acc.balance * exchangeRate : acc.balance / exchangeRate;
      return `≈ ${subCurrency} ${fmtEs(v)}`;
    }

    return `≈ ${mainCurrency} ${fmtEs(convertToMain(acc.balance, acc.currency))}`;
  };

  const ACCOUNT_COLORS: [string, string][] = [
    ['#F3BA2F', '#1A1400'], ['#1E8E5A', '#FFFFFF'], ['#6A2CFF', '#FFFFFF'], ['#E5484D', '#FFFFFF'],
  ];

  const stockPreview = stockData.slice(0, 3);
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
    <div
      className="min-h-dvh pb-32 font-sans relative overflow-x-hidden"
      style={{
        background: '#0E0E14',
        color: '#F4F4F8',
        '--bg': '14 14 20',
        '--surface-1': '29 29 41',
        '--surface-3': '34 34 46',
        '--text-primary': '244 244 248',
        '--text-secondary': '180 180 196',
        '--text-muted': '161 161 179',
        '--text-disabled': '125 125 140',
        '--border-subtle': '#2C2C3A',
      } as React.CSSProperties}
    >

      <div className={`px-4 pt-safe ${isNative ? 'mt-2' : 'mt-4'} relative z-10 flex flex-col gap-5`}>

          {/* ================= ENCABEZADO ================= */}
          <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                  <Avatar
                    name={user?.name || 'Usuario'}
                    image={user?.avatar}
                    size={40}
                    className="rounded-full shrink-0"
                  />

                  <div className="flex flex-col">
                      <p className="text-text-disabled text-nano font-black uppercase tracking-[0.2em] leading-none mb-1">
                        {greeting}
                      </p>

                      <h1 className="text-xl font-black text-text-primary leading-none tracking-tight">
                          {user?.name?.split(' ')[0] || 'Hola'}
                          <span className="text-brand-primary">.</span>
                      </h1>
                  </div>
              </div>

              <div className="flex gap-3">
                  <AnimatePresence>
                      <SyncIconButton />
                  </AnimatePresence>

                  <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setIsNotifOpen(true)}
                      className="w-8 h-8 flex items-center justify-center text-text-muted relative transition-all hover:text-text-primary"
                  >
                      <Bell size={18} />

                      {(sales.filter(s => getDaysRemaining(s.expiryDate) <= warningDays).length > 0) && (
                          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-brand-accent rounded-full shadow-dot-accent" />
                      )}
                  </motion.button>
              </div>
          </div>

          {/* ================= TARJETA PRINCIPAL (carrusel de 4 vistas) ================= */}
          {slideKeys.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
              <div
                onScroll={handleCarouselScroll}
                className="w-full [&::-webkit-scrollbar]:hidden"
                style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}
              >
                {widgets.showSales && (
                  <div style={{ position: 'relative', flex: '0 0 100%', scrollSnapAlign: 'center', height: '184px', borderRadius: '28px', overflow: 'hidden', background: 'linear-gradient(135deg,#7C4DFF 0%,#6A2CFF 50%,#B8189F 100%)', boxSizing: 'border-box', padding: '20px 22px', color: '#fff' }}>
                    <svg width="260" height="120" viewBox="0 0 260 120" fill="none" aria-hidden="true" style={{ position: 'absolute', right: '0', bottom: '0' }}><path d="M0 110 L50 80 L90 92 L150 40 L200 58 L260 8 L260 120 L0 120 Z" fill="rgba(255,255,255,0.10)"></path><path d="M0 110 L50 80 L90 92 L150 40 L200 58 L260 8" stroke="rgba(255,255,255,0.35)" strokeWidth="2"></path></svg>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: '600', color: '#fff' }}>
                      Balance total
                      <button aria-label={showBalance ? 'Ocultar balance' : 'Mostrar balance'} onClick={toggleBalance} style={{ border: '0', background: 'transparent', color: '#fff', padding: '0', display: 'flex' }}>
                        {showBalance ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                    </div>
                    <div style={{ position: 'relative', marginTop: '14px', display: 'flex', alignItems: 'baseline', gap: '8px', color: '#fff' }}>
                      <span style={{ fontSize: '18px', fontWeight: '700', opacity: '.9' }}>{mainCurrency}</span>
                      <span style={{ fontSize: '42px', fontWeight: '900', letterSpacing: '-0.03em', lineHeight: '1' }}>
                        {showBalance ? splitEs(walletStats.totalMain)[0] : '•••••'}<span style={{ fontSize: '24px', opacity: '.8' }}>,{showBalance ? splitEs(walletStats.totalMain)[1] : '••'}</span>
                      </span>
                    </div>
                    {subCurrency && (
                      <div style={{ position: 'relative', marginTop: '12px', fontSize: '13px', fontWeight: '500', color: 'rgba(255,255,255,.92)' }}>≈ {subCurrency} {showBalance ? fmtEs(walletStats.secondaryTotal) : '••••'}</div>
                    )}
                    {subCurrency && exchangeRate > 0 && (
                      <div style={{ position: 'relative', marginTop: '4px', fontSize: '13px', fontWeight: '500', color: 'rgba(255,255,255,.85)' }}>{subCurrency} {fmtEs(exchangeRate)} / {mainCurrency === 'USD' ? '$' : mainCurrency}</div>
                    )}
                  </div>
                )}

                {widgets.showProfit && (
                  <div style={{ position: 'relative', flex: '0 0 100%', scrollSnapAlign: 'center', height: '184px', borderRadius: '28px', overflow: 'hidden', background: 'linear-gradient(135deg,#047857 0%,#065F46 100%)', boxSizing: 'border-box', padding: '20px 22px', color: '#fff' }}>
                    <div style={{ fontSize: '15px', fontWeight: '600' }}>Ventas del mes</div>
                    <div style={{ marginTop: '14px', display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '18px', fontWeight: '700', opacity: '.9' }}>{mainCurrency}</span><span style={{ fontSize: '42px', fontWeight: '900', letterSpacing: '-0.03em', lineHeight: '1' }}>{splitEs(salesThisMonth)[0]}<span style={{ fontSize: '24px', opacity: '.8' }}>,{splitEs(salesThisMonth)[1]}</span></span></div>
                    <div style={{ marginTop: '12px', fontSize: '13px' }}>{salesMonthStats.count} {salesMonthStats.count === 1 ? 'venta' : 'ventas'} · últimos 12 días</div>
                    <div aria-hidden="true" style={{ position: 'absolute', left: 22, right: 22, bottom: 16, height: 36, display: 'flex', alignItems: 'flex-end', gap: 4 }}>
                      {salesMonthStats.daily.map((v, i) => (
                        <span
                          key={i}
                          style={{
                            flex: 1,
                            height: `${Math.max(8, (v / salesMonthStats.max) * 100)}%`,
                            borderRadius: 2,
                            background: i === salesMonthStats.daily.length - 1 ? '#fff' : 'rgba(255,255,255,0.45)',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {widgets.showProfit && (
                  <div style={{ position: 'relative', flex: '0 0 100%', scrollSnapAlign: 'center', height: '184px', borderRadius: '28px', overflow: 'hidden', background: 'linear-gradient(135deg,#5B21D9 0%,#A3157F 100%)', boxSizing: 'border-box', padding: '20px 22px', color: '#fff' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><span style={{ fontSize: '15px', fontWeight: '600' }}>Ganancia real</span><span style={{ fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '10px', background: 'rgba(255,255,255,.2)' }}>{profitBadge}</span></div>
                    <div style={{ marginTop: '14px', display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '18px', fontWeight: '700', opacity: '.9' }}>{mainCurrency}</span><span style={{ fontSize: '42px', fontWeight: '900', letterSpacing: '-0.03em', lineHeight: '1' }}>{splitEs(realMonthlyProfit)[0]}<span style={{ fontSize: '24px', opacity: '.8' }}>,{splitEs(realMonthlyProfit)[1]}</span></span></div>
                    <div style={{ marginTop: '12px', fontSize: '13px' }}>Ingresos − costos − retiros</div>
                    <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}><div style={{ flex: '1', height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,.25)' }}><div style={{ width: `${profitMargin}%`, height: 6, borderRadius: 3, background: '#fff' }}></div></div><span style={{ fontSize: '12px', fontWeight: '700' }}>Margen {Math.round(profitMargin)}%</span></div>
                  </div>
                )}

                {widgets.showExchangeRate && (
                  <div style={{ position: 'relative', flex: '0 0 100%', scrollSnapAlign: 'center', height: '184px', borderRadius: '28px', overflow: 'hidden', background: 'linear-gradient(135deg,#2B2B3A 0%,#3A3A4E 100%)', boxSizing: 'border-box', padding: '20px 22px', color: '#fff' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '15px', fontWeight: '600' }}>Tasa de cambio</span>
                      {!isEditingRate && (
                        <button
                          aria-label="Editar tasa de cambio"
                          onClick={() => { setRateInput(String(settings.exchangeRate || '')); setIsEditingRate(true); }}
                          style={{ width: '32px', height: '32px', borderRadius: '16px', border: '0', color: '#fff', background: 'rgba(255,255,255,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0' }}
                        ><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"></path></svg></button>
                      )}
                    </div>
                    {isEditingRate ? (
                      <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          autoFocus
                          type="number"
                          inputMode="decimal"
                          aria-label="Nueva tasa de cambio"
                          value={rateInput}
                          onChange={(e) => setRateInput(e.target.value)}
                          style={{ width: '130px', height: '44px', borderRadius: '12px', border: '1px solid rgba(255,255,255,.3)', background: 'rgba(0,0,0,.25)', color: '#fff', fontSize: '20px', fontWeight: '800', padding: '0 12px', outline: 'none' }}
                        />
                        <button aria-label="Confirmar" onClick={handleSaveRate} style={{ width: '40px', height: '40px', borderRadius: '12px', border: '0', background: '#22A06B', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0' }}><Check size={18} /></button>
                        <button aria-label="Cancelar" onClick={() => setIsEditingRate(false)} style={{ width: '40px', height: '40px', borderRadius: '12px', border: '0', background: 'rgba(255,255,255,.15)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0' }}><X size={18} /></button>
                      </div>
                    ) : (
                      <div style={{ marginTop: '14px', display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '18px', fontWeight: '700', opacity: '.9' }}>{subCurrency || 'Bs.'}</span><span style={{ fontSize: '42px', fontWeight: '900', letterSpacing: '-0.03em', lineHeight: '1' }}>{splitEs(exchangeRate)[0]}<span style={{ fontSize: '24px', opacity: '.8' }}>,{splitEs(exchangeRate)[1]}</span></span></div>
                    )}
                    <div style={{ marginTop: '12px', fontSize: '13px' }}>por cada 1 {mainCurrency}</div>
                    <div style={{ marginTop: '4px', fontSize: '13px', opacity: '.85' }}>Toca el lápiz para actualizarla</div>
                  </div>
                )}
              </div>

              {slideKeys.length > 1 && (
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }} aria-hidden="true">
                  {slideKeys.map((k, i) => (
                    <span key={k} style={{ width: i === slide ? 26 : 8, height: 8, borderRadius: 4, background: i === slide ? '#A98BFF' : '#3A3A4A', transition: 'width .2s' }} />
                  ))}
                </div>
              )}
            </div>
          )}

          <SubscriptionAlert />
          <OnboardingWidget onNavigate={setView} />

          {/* ================= INGRESOS / GASTOS ================= */}
          {widgets.showProfit && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: '12px' }}>
              <div style={{ textAlign: 'left', border: '1px solid #2C2C3A', background: 'transparent', borderRadius: '20px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px', color: '#F4F4F8' }}>
                <span style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#22A06B', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0', color: '#fff' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"></path></svg></span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0' }}>
                  <span style={{ fontSize: '13px', color: '#B4B4C4', fontWeight: '500' }}>Ingresos</span>
                  <span style={{ fontSize: '15px', fontWeight: '800', whiteSpace: 'nowrap' }}><span style={{ color: '#34D399' }}>+</span> {mainCurrency} {fmtEs(financeStats.income)}</span>
                </span>
              </div>
              <div style={{ textAlign: 'left', border: '1px solid #2C2C3A', background: 'transparent', borderRadius: '20px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px', color: '#F4F4F8' }}>
                <span style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#E5484D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0', color: '#fff' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"></path></svg></span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0' }}>
                  <span style={{ fontSize: '13px', color: '#B4B4C4', fontWeight: '500' }}>Gastos</span>
                  <span style={{ fontSize: '15px', fontWeight: '800', whiteSpace: 'nowrap' }}><span style={{ color: '#FF6B70' }}>−</span> {mainCurrency} {fmtEs(financeStats.expense)}</span>
                </span>
              </div>
            </div>
          )}

          {/* ================= ATAJOS (4 x 2) ================= */}
          {widgets.showQuickActions && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: '16px 10px' }}>
              <button onClick={() => setIsConfigModalOpen(true)} style={{ border: '0', background: 'transparent', color: '#F4F4F8', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '0', cursor: 'pointer' }}>
                <span style={{ width: '64px', height: '64px', borderRadius: '20px', background: '#A98BFF', color: '#1B0F3D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Pencil size={26} strokeWidth={2} /></span>
                <span style={{ fontSize: '12px', fontWeight: '500' }}>Editar</span>
              </button>

              {renderedActions.map((action, index) => (
                <button key={index} onClick={action.onClick} style={{ border: '0', background: 'transparent', color: '#F4F4F8', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '0', cursor: 'pointer' }}>
                  <span style={{ width: '64px', height: '64px', borderRadius: '20px', background: '#22222E', color: '#F4F4F8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><action.icon size={26} strokeWidth={2} /></span>
                  <span style={{ fontSize: '12px', fontWeight: '500' }}>{action.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* ================= VENCEN PRONTO ================= */}
          {widgets.showExpiringSales && soonGroups.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800', letterSpacing: '-0.01em' }}>
                  <span style={{ color: '#FBBF24', display: 'flex' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg></span>
                  Vencen pronto
                  <span style={{ fontSize: '12px', fontWeight: '700', padding: '2px 8px', borderRadius: '10px', background: 'rgba(251,191,36,.15)', color: '#FBBF24' }}>{expiringSalesGroups.length}</span>
                </div>
                <button onClick={() => setView('expired')} style={{ fontSize: '14px', fontWeight: '600', color: '#B9A2FF', background: 'transparent', border: '0', padding: '0' }}>Ver todas</button>
              </div>
              <div style={{ background: '#1D1D29', borderRadius: '24px', overflow: 'hidden' }}>
                {soonGroups.map((group, idx) => {
                  const groupSales = group.renewalGroups.flatMap(g => g.sales);
                  const days = Math.min(...groupSales.map(s => getDaysRemaining(s.expiryDate)));
                  const first = groupSales[0];
                  const serviceLabel = `${first?.serviceName || 'Servicio'} · ${first?.saleType === 'cuenta_completa' ? 'Cuenta completa' : 'Perfil'}${groupSales.length > 1 ? ` +${groupSales.length - 1}` : ''}`;
                  const pillLabel = days < 0 ? `Vencida ${Math.abs(days)}d` : days === 0 ? 'Hoy' : `${days} d`;
                  const pill = days <= 0
                    ? { background: 'rgba(229,72,77,.18)', color: '#FF8A8E' }
                    : { background: 'rgba(251,191,36,.15)', color: '#FBBF24' };

                  return (
                    <div key={group.clientId} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderTop: idx === 0 ? undefined : '1px solid #2C2C3A' }}>
                      <button onClick={() => setView('expired')} style={{ flex: '1', minWidth: '0', display: 'flex', alignItems: 'center', gap: '12px', border: '0', background: 'transparent', padding: '0', textAlign: 'left', color: '#F4F4F8' }}>
                        <span style={{ width: '40px', height: '40px', borderRadius: '20px', background: '#2A2A3A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '13px', flexShrink: '0' }}>{initials(group.clientName)}</span>
                        <span style={{ flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '2px' }}><span style={{ fontSize: '14px', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{group.clientName}</span><span style={{ fontSize: '12px', color: '#A1A1B3', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{serviceLabel}</span></span>
                      </button>
                      <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 10, whiteSpace: 'nowrap', ...pill }}>{pillLabel}</span>
                      <button aria-label={`Renovar a ${group.clientName}`} onClick={() => handleRenewFromDashboard(groupSales)} style={{ width: '40px', height: '40px', borderRadius: '12px', border: '0', background: '#2A2A3A', color: '#B9A2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0', flexShrink: '0' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M21 3v5h-5M3 21v-5h5"></path></svg></button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= AGENDA DE FALLAS ================= */}
          {widgets.showAgenda && failureStats.count > 0 && (
            <button onClick={() => setView('agenda')} style={{ width: '100%', textAlign: 'left', color: '#F4F4F8', display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderRadius: '20px', background: 'rgba(229,72,77,.10)', border: '1px solid rgba(229,72,77,.35)' }}>
              <span style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(229,72,77,.2)', color: '#FF8A8E', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21.7 16-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 19h16a2 2 0 0 0 1.7-3z"></path><path d="M12 9v4M12 17h.01"></path></svg></span>
              <span style={{ flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '2px' }}><span style={{ fontSize: '14px', fontWeight: '700' }}>{failureStats.count} {failureStats.count === 1 ? 'cuenta en falla' : 'cuentas en falla'}</span><span style={{ fontSize: '12px', color: '#FF9A9E' }}>{failureStats.clients === 1 ? 'Afecta a 1 cliente' : `Afectan a ${failureStats.clients} clientes`}</span></span>
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#FF9A9E' }}>Agenda</span>
            </button>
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

          {/* ================= MIS CUENTAS ================= */}
          {widgets.showSales && sortedAccounts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800', letterSpacing: '-0.01em' }}>
                  <span style={{ color: '#A98BFF', display: 'flex' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-7 10 7z"></path></svg></span>
                  Mis cuentas
                </div>
                <button onClick={() => { haptic('nav'); setView('accounts'); }} style={{ fontSize: '14px', fontWeight: '600', color: '#B9A2FF', background: 'transparent', border: '0', padding: '0' }}>Ver todas</button>
              </div>
              <div className="[&::-webkit-scrollbar]:hidden" style={{ display: 'flex', gap: '10px', overflowX: 'auto', margin: '0 -16px', padding: '0 16px 4px', scrollbarWidth: 'none' }}>
                {sortedAccounts.map((acc, i) => {
                  const [bg, fg] = ACCOUNT_COLORS[i % ACCOUNT_COLORS.length];

                  return (
                    <div key={acc.id} style={{ flex: '0 0 176px', boxSizing: 'border-box', background: '#1D1D29', borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 4, opacity: acc.isActive === false ? 0.5 : 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{ width: 28, height: 28, borderRadius: 14, background: bg, color: fg, fontWeight: 800, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{initials(acc.name)}</span><span style={{ fontSize: '13px', fontWeight: '600', color: '#D7D7E2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{acc.name}</span></div>
                      <div style={{ fontSize: '17px', fontWeight: '800', marginTop: '6px', whiteSpace: 'nowrap' }}>{acc.currency} {fmtEs(acc.balance)}</div>
                      <div style={{ fontSize: '12px', color: '#A1A1B3' }}>{accountSecondary(acc)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= STOCK ================= */}
          {widgets.showStock && stockPreview.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800', letterSpacing: '-0.01em' }}>
                  <span style={{ color: '#34D399', display: 'flex' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 2 9 5-9 5-9-5z"></path><path d="m3 12 9 5 9-5"></path><path d="m3 17 9 5 9-5"></path></svg></span>
                  Stock disponible
                </div>
                <button onClick={() => { setSelectedStockService(null); setIsStockFinderOpen(true); }} style={{ fontSize: '14px', fontWeight: '600', color: '#B9A2FF', background: 'transparent', border: '0', padding: '0' }}>Consultar</button>
              </div>
              <div style={{ background: '#1D1D29', borderRadius: '24px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {stockPreview.map(svc => {
                  const isOut = svc.totalFree === 0;
                  const isLow = !isOut && svc.totalFree <= 2;
                  const textColor = isOut ? '#FF8A8E' : isLow ? '#FBBF24' : '#34D399';
                  const barColor = isOut ? '#E5484D' : isLow ? '#FBBF24' : '#22A06B';

                  return (
                    <button key={svc.id} onClick={() => setSelectedStockService(svc)} style={{ display: 'flex', flexDirection: 'column', gap: '6px', border: '0', background: 'transparent', padding: '0', textAlign: 'left', color: '#F4F4F8', width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', width: '100%' }}><span style={{ fontWeight: '600' }}>{svc.name}</span><span style={{ fontWeight: 700, color: textColor }}>{isOut ? 'Sin stock' : `${svc.totalFree} ${svc.totalFree === 1 ? 'cupo' : 'cupos'}`}</span></div>
                      <div style={{ height: '6px', borderRadius: '3px', background: '#2A2A3A', width: '100%' }}><div style={{ width: `${isOut ? 0 : Math.max(6, (svc.totalFree / stockMax) * 100)}%`, height: 6, borderRadius: 3, background: barColor }}></div></div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= ÚLTIMOS MOVIMIENTOS ================= */}
          {widgets.showMovements && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.01em' }}>Últimos movimientos</div>
                <button onClick={() => { haptic('nav'); setView('accounts'); }} style={{ fontSize: '14px', fontWeight: '600', color: '#B9A2FF', background: 'transparent', border: '0', padding: '0' }}>Ver todos</button>
              </div>
              <div style={{ background: '#1D1D29', borderRadius: '24px', overflow: 'hidden' }}>
                {monthlyMovements.slice(0, 3).map((mov, idx) => {
                  const isIncome = mov.type === 'funding' || mov.type === 'transfer_in';

                  return (
                    <button
                      key={mov.id}
                      onClick={() => setSelectedMovement(mov)}
                      style={{ width: '100%', border: 0, background: 'transparent', color: '#F4F4F8', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderTop: idx === 0 ? undefined : '1px solid #2C2C3A' }}
                    >
                      <span style={{ width: 36, height: 36, borderRadius: 18, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isIncome ? 'rgba(34,160,107,.18)' : 'rgba(229,72,77,.18)', color: isIncome ? '#34D399' : '#FF8A8E' }}>
                        {isIncome ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"></path></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"></path></svg>}
                      </span>
                      <span style={{ flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '2px' }}><span style={{ fontSize: '14px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mov.description || 'Movimiento'}</span><span style={{ fontSize: '12px', color: '#A1A1B3' }}>{relativeDay(mov.date)} · {mov.paymentMethod || 'Manual'}</span></span>
                      <span style={{ fontSize: 14, fontWeight: 800, color: isIncome ? '#34D399' : '#FF8A8E' }}>{isIncome ? '+' : '−'}{fmtEs(mov.amount)}</span>
                    </button>
                  );
                })}

                {monthlyMovements.length === 0 && (
                  <div style={{ padding: '40px 16px', textAlign: 'center', fontSize: '13px', color: '#A1A1B3' }}>No hay movimientos este mes.</div>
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
