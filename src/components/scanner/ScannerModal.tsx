import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Lock,
  Receipt,
  Refrigerator,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { getDefaultZone, getIngredient } from '../../data/ingredients';
import { dateOffset, formatQuantity } from '../../lib/format';
import { getIngredientSafety } from '../../lib/safety';
import { featureAvailable, upsellCopy } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import { Modal } from '../ui/Modal';

type ScanSource = 'fridge' | 'receipt';
type ScanPhase = 'choose' | 'scanning' | 'review';

interface ScanSample {
  ingredientId: string;
  quantity: number;
  expiryDays: number;
}

interface DetectedItem extends ScanSample {
  key: string;
}

const SCAN_SAMPLES: Record<ScanSource, ScanSample[]> = {
  fridge: [
    { ingredientId: 'greek_yogurt', quantity: 500, expiryDays: 4 },
    { ingredientId: 'bell_pepper', quantity: 2, expiryDays: 6 },
    { ingredientId: 'spinach', quantity: 200, expiryDays: 1 },
    { ingredientId: 'cheddar', quantity: 200, expiryDays: 12 },
    { ingredientId: 'eggs', quantity: 10, expiryDays: 14 },
    { ingredientId: 'lemon', quantity: 4, expiryDays: 10 },
  ],
  receipt: [
    { ingredientId: 'salmon_fillet', quantity: 400, expiryDays: 2 },
    { ingredientId: 'sourdough_bread', quantity: 8, expiryDays: 3 },
    { ingredientId: 'banana', quantity: 6, expiryDays: 4 },
    { ingredientId: 'rolled_oats', quantity: 500, expiryDays: 180 },
    { ingredientId: 'coconut_milk', quantity: 800, expiryDays: 250 },
    { ingredientId: 'greek_yogurt', quantity: 500, expiryDays: 5 },
  ],
};

const SCAN_COPY: Record<ScanSource, { title: string; steps: [string, string, string]; resultTitle: string; resultText: string }> = {
  fridge: {
    title: 'Scanning your open fridge',
    steps: ['Detecting shelves and packaging…', 'Reading labels and quantities…', 'Checking expiry windows…'],
    resultTitle: 'Fridge scan complete',
    resultText: 'We recognised 6 items. Review the list, then add what is right to your Virtual Fridge.',
  },
  receipt: {
    title: 'Reading your grocery receipt',
    steps: ['Finding store and line items…', 'Matching items to the catalog…', 'Estimating quantities and freshness…'],
    resultTitle: 'Receipt scan complete',
    resultText: 'We recognised 6 items. Review the list, then add what is right to your Virtual Fridge.',
  },
};

/**
 * Ultra AI scanner demo. The camera / OCR step is simulated locally with
 * realistic sample detections. No image is uploaded or sent anywhere.
 */
export function ScannerModal() {
  const open = useUiStore((state) => state.scannerOpen);
  const closeScanner = useUiStore((state) => state.closeScanner);
  const openPricing = useUiStore((state) => state.openPricing);

  const tier = useAppStore((state) => state.tier);
  const safety = useAppStore((state) => state.profile.safety);
  const addFridgeItem = useAppStore((state) => state.addFridgeItem);
  const addToast = useAppStore((state) => state.addToast);

  const [phase, setPhase] = useState<ScanPhase>('choose');
  const [source, setSource] = useState<ScanSource | null>(null);
  const [progress, setProgress] = useState(0);
  const [scanLabel, setScanLabel] = useState('');
  const [detections, setDetections] = useState<DetectedItem[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const unlocked = featureAvailable(tier, 'scanner');

  useEffect(() => {
    if (!open) return;
    setPhase('choose');
    setSource(null);
    setProgress(0);
    setScanLabel('');
    setDetections([]);
    setSelected({});
  }, [open]);

  useEffect(() => {
    if (!open || phase !== 'scanning' || !source) return undefined;
    const copy = SCAN_COPY[source];
    setProgress(8);
    setScanLabel(copy.steps[0]);

    const progressTimer = window.setInterval(() => {
      setProgress((value) => Math.min(94, value + 7));
    }, 120);
    const stepTimerOne = window.setTimeout(() => setScanLabel(copy.steps[1]), 550);
    const stepTimerTwo = window.setTimeout(() => setScanLabel(copy.steps[2]), 1100);
    const finishTimer = window.setTimeout(() => {
      const currentSafety = useAppStore.getState().profile.safety;
      const items: DetectedItem[] = SCAN_SAMPLES[source].map((sample, index) => ({
        ...sample,
        key: `${source}-${sample.ingredientId}-${index}`,
      }));
      const nextSelected: Record<string, boolean> = {};
      for (const item of items) {
        nextSelected[item.key] = getIngredientSafety(item.ingredientId, currentSafety).safe;
      }
      setDetections(items);
      setSelected(nextSelected);
      setProgress(100);
      setPhase('review');
    }, 1800);

    return () => {
      window.clearInterval(progressTimer);
      window.clearTimeout(stepTimerOne);
      window.clearTimeout(stepTimerTwo);
      window.clearTimeout(finishTimer);
    };
  }, [open, phase, source]);

  const selectedCount = useMemo(
    () => detections.reduce((count, item) => count + (selected[item.key] ? 1 : 0), 0),
    [detections, selected],
  );
  const selectedSafeCount = useMemo(
    () =>
      detections.reduce(
        (count, item) => count + (getIngredientSafety(item.ingredientId, safety).safe ? 1 : 0),
        0,
      ),
    [detections, safety],
  );

  function startScan(nextSource: ScanSource) {
    setSource(nextSource);
    setDetections([]);
    setSelected({});
    setProgress(0);
    setPhase('scanning');
  }

  function resetScan() {
    setPhase('choose');
    setSource(null);
    setDetections([]);
    setSelected({});
    setProgress(0);
    setScanLabel('');
  }

  function selectAllSafe() {
    const next: Record<string, boolean> = {};
    for (const item of detections) {
      next[item.key] = getIngredientSafety(item.ingredientId, safety).safe;
    }
    setSelected(next);
  }

  function selectNone() {
    setSelected({});
  }

  function addSelected() {
    let added = 0;
    for (const item of detections) {
      if (!selected[item.key]) continue;
      const ingredient = getIngredient(item.ingredientId);
      if (!ingredient) continue;
      const result = addFridgeItem({
        ingredientId: item.ingredientId,
        quantity: item.quantity,
        unit: ingredient.unit,
        zone: getDefaultZone(item.ingredientId),
        expiryDate: dateOffset(item.expiryDays),
      });
      if (result.ok) added += 1;
    }
    if (added > 0) {
      addToast(`${added} scanned item${added === 1 ? '' : 's'} added to your Virtual Fridge.`, 'success');
    }
    closeScanner();
  }

  function handleUpgrade() {
    closeScanner();
    openPricing(upsellCopy('scanner'));
  }

  const scanCopy = source ? SCAN_COPY[source] : null;

  return (
    <Modal
      open={open}
      onClose={closeScanner}
      title="AI Fridge & Receipt Scanner"
      description="Turn a photo of your open fridge or a grocery receipt into fridge items in seconds."
      size="lg"
      footer={
        !unlocked ? (
          <button type="button" onClick={closeScanner} className="btn-secondary w-full sm:ml-auto sm:w-auto">
            Close
          </button>
        ) : phase === 'review' ? (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" onClick={resetScan} className="btn-ghost justify-center">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Scan again
            </button>
            <button type="button" onClick={addSelected} disabled={selectedCount === 0} className="btn-primary px-5 py-3">
              <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              Add {selectedCount} item{selectedCount === 1 ? '' : 's'} to fridge
            </button>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeScanner} className="btn-secondary">
              Cancel
            </button>
            {phase === 'scanning' && (
              <button type="button" className="btn-primary" disabled>
                <ScanLine className="h-4 w-4 animate-pulse" aria-hidden="true" />
                Scanning…
              </button>
            )}
          </div>
        )
      }
    >
      {!unlocked ? (
        <div className="p-6 text-center sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight text-slate-900">
            AI scanning is part of Family &amp; Ultra
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Snap your open fridge or a grocery receipt and let the app extract items, quantities and expiry dates
            automatically. Your safety filters and ad-free experience are included.
          </p>
          <button type="button" onClick={handleUpgrade} className="btn-amber mt-5 px-5 py-3">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Unlock with Family &amp; Ultra
          </button>
        </div>
      ) : phase === 'choose' ? (
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex items-start gap-2.5 rounded-2xl border border-sage-200 bg-sage-50/70 px-4 py-3 text-xs leading-relaxed text-sage-900">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sage-700" aria-hidden="true" />
            <span>
              <strong className="font-bold">Simulated demo scan.</strong> Pick a sample below to see the full flow. No
              photo is uploaded, stored or sent anywhere. In production this opens the camera or photo library.
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => startScan('fridge')}
              className="group rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-sage-300 hover:shadow-lift"
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-sage-100 to-emerald-50 text-sage-700">
                <Refrigerator className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-slate-900">Scan open fridge</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                Detects visible staples like yogurt, eggs, peppers and lemons, with an estimated expiry window.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-sage-700">
                Start fridge demo
                <ScanLine className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => startScan('receipt')}
              className="group rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lift"
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-amber-100 to-orange-50 text-amber-700">
                <Receipt className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-slate-900">Scan grocery receipt</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                Reads line items like salmon, bread, oats and coconut milk, then adds them to the right storage zones.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                Start receipt demo
                <ScanLine className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </button>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" aria-hidden="true" />
            <span>
              Detected items that conflict with your safety profile are unticked by default. You can still store them for
              someone else in the household. They will never enter your recipes.
            </span>
          </div>
        </div>
      ) : phase === 'scanning' && source && scanCopy ? (
        <div className="p-5 sm:p-8">
          <div className="mx-auto max-w-lg text-center">
            <div className="relative mx-auto h-44 w-full overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-sage-50 via-white to-amber-50">
              <div className="grain absolute inset-0 opacity-60" aria-hidden="true" />
              <div className="absolute inset-6 rounded-2xl border-2 border-dashed border-sage-300/70" aria-hidden="true" />
              <div className="absolute left-1/2 top-1/2 flex h-40 w-40 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
                <span className="text-6xl opacity-60" aria-hidden="true">
                  {source === 'fridge' ? '🧊' : '🧾'}
                </span>
              </div>
              <div
                className="absolute inset-x-6 h-0.5 rounded-full bg-sage-500 shadow-[0_0_18px_rgba(22,163,74,0.9)] transition-all duration-150"
                style={{ top: `${18 + (progress / 100) * 64}%` }}
                aria-hidden="true"
              />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sage-700 shadow-sm">
                <ScanLine className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                Demo scan
              </span>
            </div>

            <h3 className="mt-5 font-display text-xl font-extrabold tracking-tight text-slate-900">{scanCopy.title}</h3>
            <p className="mt-1.5 text-sm text-slate-500" role="status" aria-live="polite">
              {scanLabel}
            </p>
            <div className="mx-auto mt-4 h-2 w-full max-w-sm overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              <div className="h-full rounded-full bg-sage-500 transition-all duration-150" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-400">{progress}%</p>
          </div>
        </div>
      ) : phase === 'review' && source && scanCopy ? (
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3 rounded-2xl border border-sage-200 bg-sage-50/70 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white text-sage-600 shadow-sm">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-extrabold tracking-tight text-slate-900">{scanCopy.resultTitle}</h3>
                <span className="chip bg-white text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">Demo result</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{scanCopy.resultText}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">
              {selectedCount} of {detections.length} selected
              {selectedSafeCount < detections.length ? ` · ${detections.length - selectedSafeCount} conflict with your profile` : ''}
            </p>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={selectAllSafe} className="btn-secondary px-3 py-2 text-xs">
                Select safe items
              </button>
              <button type="button" onClick={selectNone} className="btn-ghost px-3 py-2 text-xs">
                Clear
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {detections.map((item) => {
              const ingredient = getIngredient(item.ingredientId);
              if (!ingredient) return null;
              const itemSafety = getIngredientSafety(item.ingredientId, safety);
              const checked = Boolean(selected[item.key]);
              const zone = getDefaultZone(item.ingredientId);
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => setSelected((previous) => ({ ...previous, [item.key]: !previous[item.key] }))}
                    className={`flex w-full items-start gap-3 px-3.5 py-3 text-left transition ${
                      checked ? 'bg-sage-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                        checked ? 'border-sage-600 bg-sage-600 text-white' : 'border-slate-300 bg-white text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-50 text-xl" aria-hidden="true">
                      {ingredient.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-slate-900">{ingredient.name}</span>
                        <span className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">
                          {formatQuantity(item.quantity, ingredient.unit)}
                        </span>
                      </span>
                      <span className="mt-1 block text-[11px] font-medium capitalize text-slate-500">
                        {zone === 'pantry' ? 'Pantry' : zone} · expiry in {item.expiryDays} day{item.expiryDays === 1 ? '' : 's'} (
                        {dateOffset(item.expiryDays)})
                      </span>
                      <span
                        className={`mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold leading-snug ${
                          itemSafety.safe ? 'text-sage-700' : 'text-coral-700'
                        }`}
                      >
                        {itemSafety.safe ? (
                          <>
                            <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Safe for your profile — ticked by default
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Conflicts with {itemSafety.reasons.join(', ')} — never used in your recipes
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="text-[11px] leading-relaxed text-slate-400">
            Estimated expiry windows are examples. Check the packaging and adjust dates after adding if needed.
          </p>
        </div>
      ) : null}
    </Modal>
  );
}
