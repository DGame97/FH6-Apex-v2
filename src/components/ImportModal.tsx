import React, { useState } from 'react';
import { Car, Drivetrain, EnginePosition, extractPIClass, generateCarId } from '../data/cars';
import { Upload, X, AlertCircle, CheckCircle, RotateCcw } from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportCars: (newCars: Car[], mode: 'replace' | 'append') => void;
  onResetToDefault: () => void;
  currentCount: number;
  theme?: 'light' | 'dark';
}

const KNOWN_RARITIES = [
  'FORZA EDITION',
  'TREASURE CAR',
  'BARN FIND',
  'LEGENDARY',
  'EPIC',
  'RARE',
  'COMMON',
];

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImportCars,
  onResetToDefault,
  currentCount,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const [inputText, setInputText] = useState('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<Car[]>([]);

  if (!isOpen) return null;

  const parseInput = (raw: string) => {
    setParseError(null);
    setParsedPreview([]);
    const text = raw.trim();
    if (!text) return;

    // 1. Check if JSON
    if (text.startsWith('[') || text.startsWith('{')) {
      try {
        const json = JSON.parse(text);
        const arrayData = Array.isArray(json) ? json : [json];
        const validCars: Car[] = [];

        for (let i = 0; i < arrayData.length; i++) {
          const item = arrayData[i];
          if (!item.name) continue;

          const year = Number(item.year) || 2020;
          const pi = String(item.pi || 'A 700');
          const piClass = item.piClass || extractPIClass(pi);
          const drivetrain = (['FWD', 'RWD', 'AWD'].includes(item.drivetrain) ? item.drivetrain : 'AWD') as Drivetrain;
          const enginePosition = (['Front', 'Mid', 'Rear'].includes(item.enginePosition)
            ? item.enginePosition
            : 'Front') as EnginePosition;

          validCars.push({
            id: generateCarId(item.name, year) + `-${Date.now().toString(36)}-${i}`,
            name: String(item.name),
            year,
            obtain: String(item.obtain || 'Autoshow'),
            value: String(item.value || '100,000 CR'),
            rarity: String(item.rarity || 'RARE'),
            country: String(item.country || 'Global'),
            sp: Number(item.sp) || 5.0,
            ha: Number(item.ha) || 5.0,
            ac: Number(item.ac) || 5.0,
            la: Number(item.la) || 5.0,
            br: Number(item.br) || 5.0,
            of: Number(item.of) || 5.0,
            pi,
            piClass,
            engine: String(item.engine || '3.5L Twin-Turbo V6'),
            enginePosition,
            drivetrain,
            transmission: String(item.transmission || '6-Speed Manual'),
            weightKg: Number(item.weightKg) || 1400,
            frontWeightPct: Number(item.frontWeightPct) || 52,
            powerHp: Number(item.powerHp) || 400,
            torqueNm: Number(item.torqueNm) || 450,
            isCustom: true,
          });
        }

        if (validCars.length === 0) {
          setParseError('No valid cars found in JSON. Ensure items have at least a "name" property.');
          return;
        }

        setParsedPreview(validCars);
      } catch (err) {
        setParseError(`JSON Parse Error: ${err instanceof Error ? err.message : 'Invalid JSON'}`);
      }
      return;
    }

    // 2. Check if 5-line Forza Wiki / labsgg paste format (with tab-separated ratings on every 5th line)
    const rawLines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('Vehicle\t'));

    if (rawLines.length >= 5 && rawLines[4]?.includes('\t')) {
      try {
        const validCars: Car[] = [];
        for (let i = 0; i + 4 < rawLines.length; i += 5) {
          const titleLine = rawLines[i];
          const yearMatch = titleLine.match(/\s(\d{4})$/);
          const year = yearMatch ? parseInt(yearMatch[1], 10) : 2020;
          const name = yearMatch ? titleLine.slice(0, yearMatch.index).trim() : titleLine;
          const obtain = rawLines[i + 1].replace(/^"|"$/g, '');
          const value = rawLines[i + 2];
          const rcLine = rawLines[i + 3];
          let rarity = 'COMMON';
          let country = rcLine;
          for (const r of KNOWN_RARITIES) {
            if (rcLine.startsWith(r + ' ')) {
              rarity = r;
              country = rcLine.slice(r.length + 1).trim();
              break;
            }
          }
          const stats = rawLines[i + 4].split('\t');
          if (stats.length >= 7) {
            const [sp, ha, ac, la, br, of, rawPi] = stats;
            const pi = rawPi.replace(/^(S1|S2|D|C|B|A|R)(\d+)$/, '$1 $2');
            validCars.push({
              id: generateCarId(name, year) + `-${Date.now().toString(36)}-${i}`,
              name,
              year,
              obtain,
              value,
              rarity,
              country,
              sp: parseFloat(sp) || 5.0,
              ha: parseFloat(ha) || 5.0,
              ac: parseFloat(ac) || 5.0,
              la: parseFloat(la) || 5.0,
              br: parseFloat(br) || 5.0,
              of: parseFloat(of) || 5.0,
              pi,
              piClass: extractPIClass(pi),
              engine: '3.0L Twin-Turbo I6',
              enginePosition: 'Front',
              drivetrain: 'RWD',
              transmission: '6-Speed Manual',
              weightKg: 1450,
              frontWeightPct: 52,
              powerHp: 420,
              torqueNm: 480,
              isCustom: true,
            });
          }
        }
        if (validCars.length > 0) {
          setParsedPreview(validCars);
          return;
        }
      } catch {
        // Fallback to CSV
      }
    }

    // 3. Attempt CSV parsing
    try {
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setParseError('Input must be valid JSON, a CSV with headers, or 5-line Forza Wiki table blocks.');
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
      const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('model') || h.includes('car'));
      if (nameIdx === -1) {
        setParseError('CSV header must contain a column for vehicle name (e.g. "name" or "model").');
        return;
      }

      const yearIdx = headers.findIndex((h) => h === 'year');
      const piIdx = headers.findIndex((h) => h === 'pi');
      const driveIdx = headers.findIndex((h) => h.includes('drive'));
      const engineIdx = headers.findIndex((h) => h === 'engine');
      const enginePosIdx = headers.findIndex((h) => h.includes('pos') || h.includes('layout'));
      const transIdx = headers.findIndex((h) => h.includes('trans') || h.includes('gear'));
      const weightIdx = headers.findIndex((h) => h.includes('weight'));
      const powerIdx = headers.findIndex((h) => h.includes('power') || h.includes('hp'));
      const torqueIdx = headers.findIndex((h) => h.includes('torque') || h.includes('nm'));
      const countryIdx = headers.findIndex((h) => h.includes('country'));
      const obtainIdx = headers.findIndex((h) => h.includes('obtain'));
      const valueIdx = headers.findIndex((h) => h.includes('value') || h.includes('cr'));
      const rarityIdx = headers.findIndex((h) => h.includes('rarity'));

      const validCars: Car[] = [];

      for (let i = 1; i < lines.length; i++) {
        const row = lines[i].split(',').map((val) => val.trim().replace(/^["']|["']$/g, ''));
        const name = row[nameIdx];
        if (!name) continue;

        const year = yearIdx >= 0 ? Number(row[yearIdx]) || 2020 : 2020;
        const pi = piIdx >= 0 && row[piIdx] ? row[piIdx] : 'A 700';
        const drivetrain = (driveIdx >= 0 && ['FWD', 'RWD', 'AWD'].includes(row[driveIdx].toUpperCase())
          ? row[driveIdx].toUpperCase()
          : 'AWD') as Drivetrain;
        const enginePosition = (enginePosIdx >= 0 && ['Front', 'Mid', 'Rear'].includes(row[enginePosIdx])
          ? row[enginePosIdx]
          : 'Front') as EnginePosition;

        validCars.push({
          id: generateCarId(name, year) + `-${Date.now().toString(36)}-${i}`,
          name,
          year,
          obtain: obtainIdx >= 0 ? row[obtainIdx] || 'Autoshow' : 'Autoshow',
          value: valueIdx >= 0 ? row[valueIdx] || '100,000 CR' : '100,000 CR',
          rarity: rarityIdx >= 0 ? row[rarityIdx] || 'RARE' : 'RARE',
          country: countryIdx >= 0 ? row[countryIdx] || 'Global' : 'Global',
          sp: 6.5,
          ha: 6.5,
          ac: 6.5,
          la: 6.5,
          br: 6.5,
          of: 5.5,
          pi,
          piClass: extractPIClass(pi),
          engine: engineIdx >= 0 && row[engineIdx] ? row[engineIdx] : '3.0L Twin-Turbo I6',
          enginePosition,
          drivetrain,
          transmission: transIdx >= 0 && row[transIdx] ? row[transIdx] : '6-Speed Manual',
          weightKg: weightIdx >= 0 ? Number(row[weightIdx]) || 1400 : 1400,
          frontWeightPct: 52,
          powerHp: powerIdx >= 0 ? Number(row[powerIdx]) || 400 : 400,
          torqueNm: torqueIdx >= 0 ? Number(row[torqueIdx]) || 450 : 450,
          isCustom: true,
        });
      }

      if (validCars.length === 0) {
        setParseError('Could not extract valid vehicles from CSV lines.');
        return;
      }

      setParsedPreview(validCars);
    } catch (err) {
      setParseError(`CSV Parse Error: ${err instanceof Error ? err.message : 'Invalid formatting'}`);
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInputText(val);
    parseInput(val);
  };

  const handleLoadSampleJson = () => {
    const sample = JSON.stringify(
      [
        {
          name: "Pagani Huayra R",
          year: 2021,
          obtain: "Hard to Find",
          value: "2,750,000 CR",
          rarity: "LEGENDARY",
          country: "Italy",
          sp: 8.7,
          ha: 9.5,
          ac: 7.8,
          la: 8.2,
          br: 10.0,
          of: 5.0,
          pi: "R 954",
          engine: "6.0L Naturally Aspirated AMG V12",
          enginePosition: "Mid",
          drivetrain: "RWD",
          transmission: "6-Speed Xtrac Sequential",
          weightKg: 1050,
          frontWeightPct: 44,
          powerHp: 850,
          torqueNm: 750
        },
        {
          name: "Mercedes-AMG ONE",
          year: 2021,
          obtain: "Autoshow, Wheelspin",
          value: "2,800,000 CR",
          rarity: "LEGENDARY",
          country: "Germany",
          sp: 8.5,
          ha: 8.7,
          ac: 10.0,
          la: 9.4,
          br: 9.6,
          of: 5.3,
          pi: "S2 900",
          engine: "1.6L Turbo V6 F1 Hybrid",
          enginePosition: "Mid",
          drivetrain: "AWD",
          transmission: "7-Speed Automated Manual",
          weightKg: 1695,
          frontWeightPct: 47,
          powerHp: 1049,
          torqueNm: 1000
        }
      ],
      null,
      2
    );
    setInputText(sample);
    parseInput(sample);
  };

  const handleLoadSampleCsv = () => {
    const sample = `name,year,pi,engine,enginePosition,drivetrain,transmission,weightKg,powerHp,torqueNm,country
Mazda RX-7 Spirit R,2002,A 645,1.3L Twin-Rotor Turbo,Front,RWD,5-Speed Manual,1270,280,314,Japan
Nissan Silvia S15 Spec-R Aero,2000,B 560,2.0L Turbocharged I4,Front,RWD,6-Speed Manual,1240,250,275,Japan
Lotus Emira V6,2022,A 690,3.5L Supercharged V6,Mid,RWD,6-Speed Manual,1405,400,420,United Kingdom`;
    setInputText(sample);
    parseInput(sample);
  };

  const handleConfirmImport = () => {
    if (parsedPreview.length === 0) return;
    onImportCars(parsedPreview, importMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={`border rounded-none max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto flex flex-col justify-between shadow-2xl ${
          isLight
            ? 'bg-white border-zinc-300 text-[#18181B]'
            : 'bg-zinc-950 border-white/15 text-white'
        }`}
      >
        <div>
          <div
            className={`flex items-center justify-between pb-3 border-b ${
              isLight ? 'border-zinc-200' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#D4FF00] text-black flex items-center justify-center border border-black/30">
                <Upload className="w-4 h-4" />
              </div>
              <h2
                className={`text-lg font-display font-black italic uppercase ${
                  isLight ? 'text-[#18181B]' : 'text-white'
                }`}
              >
                Import Full Roster (CSV / JSON / Wiki)
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Close Import Modal"
              className={`p-1 rounded-none transition-colors cursor-pointer ${
                isLight
                  ? 'text-zinc-500 hover:text-[#18181B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className={`text-xs mt-2.5 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Paste car database records from Forza Horizon wikis (5-line format), CSV spreadsheets, or JSON dumps. Currently holding{' '}
            <strong className={isLight ? 'text-[#18181B]' : 'text-zinc-200'}>
              {currentCount} vehicles
            </strong>
            .
          </p>

          {/* Format helpers */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-[11px] font-mono text-zinc-500">Quick Samples:</span>
            <button
              type="button"
              onClick={handleLoadSampleJson}
              className={`px-2.5 py-1 text-xs font-mono border rounded-none cursor-pointer ${
                isLight
                  ? 'bg-[#F4F5F7] hover:bg-zinc-200 border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-white/15 text-zinc-300'
              }`}
            >
              Paste Sample JSON
            </button>
            <button
              type="button"
              onClick={handleLoadSampleCsv}
              className={`px-2.5 py-1 text-xs font-mono border rounded-none cursor-pointer ${
                isLight
                  ? 'bg-[#F4F5F7] hover:bg-zinc-200 border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-white/15 text-zinc-300'
              }`}
            >
              Paste Sample CSV
            </button>
            <button
              type="button"
              onClick={() => {
                onResetToDefault();
                onClose();
              }}
              className={`ml-auto px-2.5 py-1 text-xs font-mono border rounded-none flex items-center gap-1 cursor-pointer ${
                isLight
                  ? 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-700'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-white/15 text-rose-400'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              Reset to 657 Stock Roster
            </button>
          </div>

          {/* Text Area Input */}
          <div className="mt-3">
            <textarea
              rows={8}
              value={inputText}
              onChange={handleTextChange}
              placeholder="Paste JSON, CSV, or raw Forza Wiki table rows here..."
              className={`w-full p-3 border rounded-none text-xs font-mono focus:outline-none focus:border-[#FF006E] ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300 text-[#18181B] placeholder-zinc-400'
                  : 'bg-black/60 border-white/15 text-zinc-200 placeholder-zinc-600'
              }`}
            />
          </div>

          {/* Validation Feedback */}
          {parseError && (
            <div
              className={`mt-2 p-2.5 border rounded-none text-xs flex items-center gap-2 ${
                isLight
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'bg-rose-950/40 border-rose-800/80 text-rose-300'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {parsedPreview.length > 0 && (
            <div
              className={`mt-2 p-2.5 border rounded-none text-xs flex items-center justify-between ${
                isLight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-emerald-950/30 border-emerald-800/80 text-emerald-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle
                  className={`w-4 h-4 shrink-0 ${
                    isLight ? 'text-emerald-700' : 'text-emerald-400'
                  }`}
                />
                <span>
                  Valid records detected: <strong>{parsedPreview.length} cars</strong> ready to import.
                </span>
              </div>
              <span
                className={`text-[11px] font-mono ${
                  isLight ? 'text-emerald-700' : 'text-emerald-400'
                }`}
              >
                Preview: {parsedPreview[0]?.name} ({parsedPreview[0]?.year})
              </span>
            </div>
          )}
        </div>

        {/* Footer Options */}
        <div
          className={`pt-4 mt-4 border-t flex flex-wrap items-center justify-between gap-3 ${
            isLight ? 'border-zinc-200' : 'border-white/10'
          }`}
        >
          <div className="flex items-center gap-3 text-xs font-mono">
            <label
              className={`flex items-center gap-1.5 cursor-pointer ${
                isLight ? 'text-zinc-700' : 'text-zinc-300'
              }`}
            >
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'append'}
                onChange={() => setImportMode('append')}
                className="accent-[#FF006E]"
              />
              <span>Append to Roster ({currentCount} + {parsedPreview.length})</span>
            </label>

            <label
              className={`flex items-center gap-1.5 cursor-pointer ${
                isLight ? 'text-zinc-700' : 'text-zinc-300'
              }`}
            >
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-[#FF006E]"
              />
              <span>Replace Entire Catalog</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 text-xs font-mono uppercase cursor-pointer ${
                isLight
                  ? 'text-zinc-600 hover:text-[#18181B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsedPreview.length === 0}
              onClick={handleConfirmImport}
              className={`px-5 py-2 text-xs font-mono font-bold uppercase rounded-none transition-colors ${
                parsedPreview.length > 0
                  ? 'bg-[#FF006E] hover:bg-[#e00060] text-white cursor-pointer shadow-sm'
                  : isLight
                  ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              Import {parsedPreview.length > 0 ? `${parsedPreview.length} Cars` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

