/**
 * Laboratorio del sistema de diseño (SOLO desarrollo).
 *
 * Muestra todos los tokens y componentes base en tema OSCURO y CLARO a la vez
 * (cada columna fija su tema con `theme-dark` / `theme-light`). Sirve para:
 *   · revisar la paridad claro/oscuro de un vistazo,
 *   · ver el efecto de cambiar un token en src/styles/tokens.css,
 *   · documentar el lenguaje visual para quien siga construyendo.
 * No forma parte del build de producción (no es una entrada de Vite).
 */
import React, { useState } from 'react';
import { Mail, Lock, Search as SearchIcon, ArrowRight, Plus, Trash2, Eye } from 'lucide-react';
import Button, { ButtonVariant } from '../components/ui/Button';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import Switch from '../components/ui/Switch';
import Checkbox, { RadioGroup } from '../components/ui/Checkbox';
import SegmentedTabs from '../components/ui/SegmentedTabs';
import { Input, Select, Textarea, SearchInput } from '../components/ui/Input';

const SWATCH_GROUPS: { title: string; items: { name: string; cls: string }[] }[] = [
  { title: 'Marca', items: [
    { name: 'primary', cls: 'bg-brand-primary' }, { name: 'primary-hi', cls: 'bg-brand-primary-hi' },
    { name: 'accent', cls: 'bg-brand-accent' }, { name: 'lime', cls: 'bg-brand-lime' },
    { name: 'whatsapp', cls: 'bg-brand-whatsapp' }, { name: 'telegram', cls: 'bg-brand-telegram' } ] },
  { title: 'Superficies', items: [
    { name: 'bg', cls: 'bg-bg' }, { name: 'surface-1', cls: 'bg-surface-1' }, { name: 'surface-2', cls: 'bg-surface-2' },
    { name: 'surface-3', cls: 'bg-surface-3' }, { name: 'surface-4', cls: 'bg-surface-4' }, { name: 'sunken', cls: 'bg-surface-sunken' } ] },
  { title: 'Texto', items: [
    { name: 'primary', cls: 'bg-text-primary' }, { name: 'secondary', cls: 'bg-text-secondary' }, { name: 'muted', cls: 'bg-text-muted' },
    { name: 'disabled', cls: 'bg-text-disabled' }, { name: 'faint', cls: 'bg-text-faint' } ] },
  { title: 'Estado', items: [
    { name: 'success', cls: 'bg-status-success' }, { name: 'danger', cls: 'bg-status-danger' }, { name: 'warning', cls: 'bg-status-warning' },
    { name: 'info', cls: 'bg-status-info' }, { name: 'expiring', cls: 'bg-status-expiring' }, { name: 'neutral', cls: 'bg-status-neutral' } ] },
  { title: 'Acentos', items: [
    { name: 'indigo', cls: 'bg-accent-indigo' }, { name: 'violet', cls: 'bg-accent-violet' }, { name: 'purple', cls: 'bg-accent-purple' },
    { name: 'pink', cls: 'bg-accent-pink' }, { name: 'rose', cls: 'bg-accent-rose' }, { name: 'cyan', cls: 'bg-accent-cyan' }, { name: 'teal', cls: 'bg-accent-teal' } ] },
];

const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger', 'success', 'inverse'];

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mt-8 mb-3 text-tiny font-bold uppercase tracking-eyebrow text-text-muted">{children}</h3>
);

/** Módulo de acceso: pestañas + correo + Recordarme + Continuar (el ejemplo de paridad). */
const LoginModule: React.FC = () => {
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [remember, setRemember] = useState(true);
  return (
    <Card pad="lg" className="flex flex-col gap-4 max-w-sm">
      <SegmentedTabs variant="pill" ariaLabel="Acceso" value={tab} onChange={setTab}
        tabs={[{ id: 'in', label: 'Entrar' }, { id: 'up', label: 'Registro' }]} />
      <Input label="Correo" type="email" leftIcon={<Mail size={18} />} placeholder="admin@empresa.com" defaultValue="ana@empresa.com" />
      <Input label="Contraseña" type="password" leftIcon={<Lock size={18} />} placeholder="••••••••" rightSlot={<Eye size={18} className="text-text-muted" />} />
      <div className="flex items-center justify-between">
        <span id="rem" className="text-sm font-medium text-text-secondary">Recordarme</span>
        <Switch checked={remember} onChange={setRemember} aria-labelledby="rem" />
      </div>
      <Button fullWidth rightIcon={<ArrowRight size={18} />}>Continuar</Button>
    </Card>
  );
};

const Showcase: React.FC<{ onOpenModal: () => void }> = ({ onOpenModal }) => {
  const [sw, setSw] = useState(true);
  const [radio, setRadio] = useState<'a' | 'b'>('a');
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [chip, setChip] = useState<'a' | 'b'>('a');
  return (
    <div className="p-6 space-y-1">
      <SectionTitle>Módulo de acceso</SectionTitle>
      <LoginModule />

      <SectionTitle>Colores</SectionTitle>
      {SWATCH_GROUPS.map((g) => (
        <div key={g.title} className="mb-3">
          <p className="mb-1.5 text-caption text-text-muted">{g.title}</p>
          <div className="flex flex-wrap gap-2">
            {g.items.map((i) => (
              <div key={i.name} className="w-16">
                <div className={`h-10 rounded-sm border border-border-subtle ${i.cls}`} />
                <p className="mt-1 text-micro text-text-muted truncate">{i.name}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-2 mt-2">
        <span className="px-3 py-1 rounded-chip text-caption font-semibold bg-status-success/10 text-status-success-soft border border-status-success/20">Activa</span>
        <span className="px-3 py-1 rounded-chip text-caption font-semibold bg-status-warning/10 text-status-warning-soft border border-status-warning/20">Por vencer</span>
        <span className="px-3 py-1 rounded-chip text-caption font-semibold bg-status-danger/10 text-status-danger-soft border border-status-danger/20">Vencida</span>
        <span className="px-3 py-1 rounded-chip text-caption font-semibold bg-status-neutral/10 text-status-neutral-soft border border-status-neutral/20">Inactiva</span>
      </div>

      <SectionTitle>Tipografía</SectionTitle>
      <div className="space-y-1">
        <p className="text-display font-black leading-none">Display 40</p>
        <p className="text-display-sm font-bold">Display S 26</p>
        <p className="text-title font-bold">Título 20</p>
        <p className="text-body-lg">Cuerpo grande 15 — texto principal de lectura</p>
        <p className="text-body text-text-secondary">Cuerpo 14 — texto secundario</p>
        <p className="text-label text-text-muted">Etiqueta 12 · text-muted</p>
        <p className="text-tiny font-semibold uppercase tracking-eyebrow text-text-disabled">Eyebrow 10 · disabled</p>
        <p className="font-mono text-body-sm text-text-muted">1,234.56 USD · font-mono</p>
      </div>

      <SectionTitle>Botones</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {VARIANTS.map((v) => <Button key={v} variant={v}>{v}</Button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <Button size="sm">sm 40</Button><Button size="md">md 48</Button><Button size="lg">lg 52</Button>
        <Button variant="secondary" leftIcon={<Plus size={16} />}>Con icono</Button>
        <Button variant="danger" leftIcon={<Trash2 size={16} />}>Eliminar</Button>
        <Button disabled>Deshabilitado</Button>
        <Button loading>Cargando</Button>
        <Button iconOnly aria-label="Agregar" variant="secondary"><Plus size={18} /></Button>
      </div>

      <SectionTitle>Campos</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Por defecto" placeholder="Escribe…" />
        <Input label="Con valor" defaultValue="Netflix Premium" />
        <Input label="Error" defaultValue="abc" error="Ingresa un correo válido" />
        <Input label="Éxito" defaultValue="ana@empresa.com" success />
        <Input label="Deshabilitado" defaultValue="No editable" disabled />
        <Select label="Select" defaultValue="b"><option value="a">Opción A</option><option value="b">Opción B</option></Select>
        <SearchInput placeholder="Buscar clientes…" containerClassName="col-span-2" />
        <Textarea label="Textarea" placeholder="Notas…" containerClassName="col-span-2" rows={2} />
      </div>

      <SectionTitle>Tarjetas</SectionTitle>
      <div className="grid grid-cols-3 gap-3">
        {(['default', 'flat', 'elevated', 'interactive', 'ghost'] as const).map((v) => (
          <Card key={v} variant={v} pad="sm"><p className="text-caption font-bold">{v}</p><p className="text-micro text-text-muted">Card · {v}</p></Card>
        ))}
        <Card pad="sm" className="bg-brand-gradient border-transparent"><p className="text-caption font-bold text-on-brand">Degradado de marca</p><p className="text-micro text-on-brand/70">text-on-brand</p></Card>
      </div>

      <SectionTitle>Controles</SectionTitle>
      <div className="space-y-3">
        <div className="flex items-center gap-6">
          <Switch checked={sw} onChange={setSw} aria-label="Interruptor" /><Switch checked={!sw} onChange={() => setSw(!sw)} aria-label="Interruptor 2" />
          <Checkbox label="Checkbox" defaultChecked />
          <RadioGroup legend="Radio" hideLegend value={radio} onChange={setRadio} orientation="horizontal" options={[{ value: 'a', label: 'Uno' }, { value: 'b', label: 'Dos' }]} />
        </div>
        <SegmentedTabs ariaLabel="segmentado" value={seg} onChange={setSeg} tabs={[{ id: 'a', label: 'Ventas', icon: SearchIcon }, { id: 'b', label: 'Gastos' }, { id: 'c', label: 'Reportes' }]} />
        <SegmentedTabs variant="chips" ariaLabel="chips" value={chip} onChange={setChip} tabs={[{ id: 'a', label: 'Este mes' }, { id: 'b', label: 'Año' }]} />
      </div>

      <SectionTitle>Radios y sombras</SectionTitle>
      <div className="flex flex-wrap gap-3">
        {(['rounded-xs', 'rounded-sm', 'rounded-control', 'rounded-lg', 'rounded-card', 'rounded-2xl', 'rounded-chip'] as const).map((r) => (
          <div key={r} className={`w-20 h-12 bg-surface-3 border border-border-strong ${r} grid place-items-center text-micro text-text-muted`}>{r.replace('rounded-', '')}</div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 mt-3">
        {(['shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-modal', 'shadow-glow-primary'] as const).map((sh) => (
          <div key={sh} className={`w-24 h-14 rounded-control bg-surface-1 border border-hairline grid place-items-center text-micro text-text-muted ${sh}`}>{sh.replace('shadow-', '')}</div>
        ))}
      </div>

      <div className="pt-4"><Button variant="secondary" onClick={onOpenModal}>Abrir modal</Button></div>
    </div>
  );
};

const DesignSystemLab: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [rootTheme, setRootTheme] = useState<'dark' | 'light'>('dark');
  React.useEffect(() => {
    document.documentElement.classList.toggle('light', rootTheme === 'light');
    document.documentElement.classList.toggle('dark', rootTheme === 'dark');
  }, [rootTheme]);
  return (
    <div className="min-h-screen bg-bg text-text-primary">
      <div className="px-6 py-4 flex items-center justify-between border-b border-hairline">
        <div><h1 className="text-title font-bold">Noova · Sistema de diseño</h1>
          <p className="text-caption text-text-muted">Tokens y componentes base · oscuro (izq.) y claro (der.) · fuente: src/styles/tokens.css</p></div>
        <Button size="sm" variant="outline" onClick={() => setRootTheme(rootTheme === 'dark' ? 'light' : 'dark')}>Tema de la página: {rootTheme}</Button>
      </div>
      <div className="grid grid-cols-2">
        <div id="island-dark" className="theme-dark bg-bg text-text-primary"><Showcase onOpenModal={() => setOpen(true)} /></div>
        <div id="island-light" className="theme-light bg-bg text-text-primary"><Showcase onOpenModal={() => setOpen(true)} /></div>
      </div>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Editar cliente" size="sm">
        <div className="space-y-field-gap">
          <Input label="Nombre" defaultValue="Ana Pérez" />
          <Input label="Teléfono" placeholder="+58…" />
          <Card variant="flat" pad="sm"><p className="text-caption text-text-muted">Tarjeta dentro del modal</p></Card>
          <div className="flex gap-2 pt-2">
            <Button variant="ghost" fullWidth onClick={() => setOpen(false)}>Cancelar</Button>
            <Button fullWidth size="lg">Guardar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DesignSystemLab;
