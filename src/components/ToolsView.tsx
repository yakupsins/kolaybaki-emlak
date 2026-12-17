import React, { useMemo, useState } from 'react';
import { Calculator, Landmark, Percent, Scale } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const ToolsView: React.FC = () => {
  // 1. Komisyon / Hizmet Bedeli State
  const [commType, setCommType] = useState<'sale' | 'rent'>('sale');
  const [saleAmount, setSaleAmount] = useState('8950000');
  const [buyerRate, setBuyerRate] = useState('2');
  const [sellerRate, setSellerRate] = useState('2');
  const [monthlyRent, setMonthlyRent] = useState('45000');
  const [rentMonths, setRentMonths] = useState('1');
  const [vatRate, setVatRate] = useState('20');

  const commissionResult = useMemo(() => {
    const kdv = (Number(vatRate) || 0) / 100;
    if (commType === 'sale') {
      const price = Number(saleAmount) || 0;
      const buyerFee = price * ((Number(buyerRate) || 0) / 100);
      const sellerFee = price * ((Number(sellerRate) || 0) / 100);
      const netTotal = buyerFee + sellerFee;
      const vatAmount = netTotal * kdv;
      return {
        buyerFeeWithVat: buyerFee * (1 + kdv),
        sellerFeeWithVat: sellerFee * (1 + kdv),
        netTotal,
        vatAmount,
        grossTotal: netTotal + vatAmount,
      };
    } else {
      const rent = Number(monthlyRent) || 0;
      const months = Number(rentMonths) || 1;
      const netTotal = rent * months;
      const vatAmount = netTotal * kdv;
      return {
        buyerFeeWithVat: netTotal + vatAmount,
        sellerFeeWithVat: 0,
        netTotal,
        vatAmount,
        grossTotal: netTotal + vatAmount,
      };
    }
  }, [commType, saleAmount, buyerRate, sellerRate, monthlyRent, rentMonths, vatRate]);

  // 2. Konut Kredisi Hesaplayıcı State
  const [loanAmount, setLoanAmount] = useState('3500000');
  const [loanMonths, setLoanMonths] = useState('120');
  const [monthlyInterestRate, setMonthlyInterestRate] = useState('2.89');

  const loanResult = useMemo(() => {
    const P = Number(loanAmount) || 0;
    const n = Math.max(1, Number(loanMonths) || 1);
    const r = (Number(monthlyInterestRate) || 0) / 100;

    if (r <= 0) {
      return {
        monthlyPayment: P / n,
        totalPayment: P,
        totalInterest: 0,
      };
    }
    const factor = Math.pow(1 + r, n);
    const monthlyPayment = (P * (r * factor)) / (factor - 1);
    const totalPayment = monthlyPayment * n;
    return {
      monthlyPayment,
      totalPayment,
      totalInterest: totalPayment - P,
    };
  }, [loanAmount, loanMonths, monthlyInterestRate]);

  // 3. Tapu Harcı Hesaplayıcı State
  const [deedValue, setDeedValue] = useState('8950000');
  const [deedBuyerRate, setDeedBuyerRate] = useState('2');
  const [deedSellerRate, setDeedSellerRate] = useState('2');
  const [revolvingFee, setRevolvingFee] = useState('3540');

  const deedResult = useMemo(() => {
    const val = Number(deedValue) || 0;
    const buyerTax = val * ((Number(deedBuyerRate) || 0) / 100);
    const sellerTax = val * ((Number(deedSellerRate) || 0) / 100);
    const rev = Number(revolvingFee) || 0;
    return {
      buyerTax,
      sellerTax,
      rev,
      total: buyerTax + sellerTax + rev,
    };
  }, [deedValue, deedBuyerRate, deedSellerRate, revolvingFee]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
          Emlak Araçları & Finansal Hesaplayıcılar
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Hizmet bedeli, konut kredisi taksit ve tapu harcı hesaplamalarını müşterilerinizle anında paylaşın
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* 1. Hizmet Bedeli / Komisyon Hesaplayıcı */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Percent className="w-4 h-4 text-[#C5A028]" />
            <h3 className="text-base font-semibold text-[#0F172A]">
              Hizmet Bedeli / Komisyon
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setCommType('sale')}
              className={`py-2 rounded-md font-semibold transition-colors ${
                commType === 'sale' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
              }`}
            >
              Satılık (%2 + %2)
            </button>
            <button
              type="button"
              onClick={() => setCommType('rent')}
              className={`py-2 rounded-md font-semibold transition-colors ${
                commType === 'rent' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
              }`}
            >
              Kiralık (1 Kira)
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {commType === 'sale' ? (
              <>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Satış Bedeli (TL)
                  </label>
                  <input
                    type="number"
                    value={saleAmount}
                    onChange={(e) => setSaleAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Alıcı (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={buyerRate}
                      onChange={(e) => setBuyerRate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Satıcı (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={sellerRate}
                      onChange={(e) => setSellerRate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">KDV (%)</label>
                    <input
                      type="number"
                      value={vatRate}
                      onChange={(e) => setVatRate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Aylık Kira Bedeli (TL)
                  </label>
                  <input
                    type="number"
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kira Çarpanı</label>
                    <input
                      type="number"
                      step="0.5"
                      value={rentMonths}
                      onChange={(e) => setRentMonths(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">KDV (%)</label>
                    <input
                      type="number"
                      value={vatRate}
                      onChange={(e) => setVatRate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">
                {commType === 'sale' ? 'Alıcı Payı (KDV Dahil)' : 'Kiracı Hizmet Bedeli (KDV Dahil)'}
              </span>
              <span className="font-mono-num font-semibold">
                {formatCurrency(commissionResult.buyerFeeWithVat, 'TL')}
              </span>
            </div>
            {commType === 'sale' && (
              <div className="flex justify-between">
                <span className="text-slate-600">Satıcı Payı (KDV Dahil)</span>
                <span className="font-mono-num font-semibold">
                  {formatCurrency(commissionResult.sellerFeeWithVat, 'TL')}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">KDV Tutarı</span>
              <span className="font-mono-num">{formatCurrency(commissionResult.vatAmount, 'TL')}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-[#0F172A]">
              <span>Toplam Hizmet Bedeli</span>
              <span className="font-mono-num">{formatCurrency(commissionResult.grossTotal, 'TL')}</span>
            </div>
          </div>
        </section>

        {/* 2. Konut Kredisi Aylık Taksit Hesaplayıcı */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Landmark className="w-4 h-4 text-[#C5A028]" />
            <h3 className="text-base font-semibold text-[#0F172A]">Konut Kredisi Hesaplayıcı</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kredi Tutarı (TL)</label>
              <input
                type="number"
                value={loanAmount}
                onChange={(e) => setLoanAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vade (Ay)</label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={loanMonths}
                  onChange={(e) => setLoanMonths(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Aylık Faiz (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={monthlyInterestRate}
                  onChange={(e) => setMonthlyInterestRate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[36, 60, 120, 180].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLoanMonths(String(m))}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-mono-num ${
                    Number(loanMonths) === m
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {m} Ay
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between text-sm font-bold text-[#0F172A]">
              <span>Aylık Taksit</span>
              <span className="font-mono-num text-[#9A7B16]">
                {formatNumber(loanResult.monthlyPayment, 0)} TL
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200">
              <span className="text-slate-600">Toplam Geri Ödeme</span>
              <span className="font-mono-num font-semibold">
                {formatNumber(loanResult.totalPayment, 0)} TL
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Toplam Faiz Yükü</span>
              <span className="font-mono-num">{formatNumber(loanResult.totalInterest, 0)} TL</span>
            </div>
          </div>
        </section>

        {/* 3. Tapu Harcı Hesaplayıcı */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Scale className="w-4 h-4 text-[#C5A028]" />
            <h3 className="text-base font-semibold text-[#0F172A]">Tapu Harcı Hesaplayıcı</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tapu Satış Beyan Bedeli (TL)
              </label>
              <input
                type="number"
                value={deedValue}
                onChange={(e) => setDeedValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alıcı (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={deedBuyerRate}
                  onChange={(e) => setDeedBuyerRate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Satıcı (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={deedSellerRate}
                  onChange={(e) => setDeedSellerRate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Döner Serm.</label>
                <input
                  type="number"
                  value={revolvingFee}
                  onChange={(e) => setRevolvingFee(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono-num"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Alıcı Tapu Harcı (%{deedBuyerRate})</span>
              <span className="font-mono-num font-semibold">
                {formatCurrency(deedResult.buyerTax, 'TL')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Satıcı Tapu Harcı (%{deedSellerRate})</span>
              <span className="font-mono-num font-semibold">
                {formatCurrency(deedResult.sellerTax, 'TL')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Döner Sermaye Bedeli</span>
              <span className="font-mono-num">{formatCurrency(deedResult.rev, 'TL')}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-[#0F172A]">
              <span>Toplam Tapu Masrafı</span>
              <span className="font-mono-num">{formatCurrency(deedResult.total, 'TL')}</span>
            </div>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-500">
            <Calculator className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C5A028]" />
            <span>
              Standart tapu harcı alıcı ve satıcı için ayrı ayrı %2 olarak uygulanır; oranları isteğe göre değiştirebilirsiniz.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
