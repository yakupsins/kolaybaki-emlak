import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Advisor, AgendaTask, Property, TaskType } from '../types';
import { daysUntil, formatDateTR } from '../utils/formatters';

interface AgendaViewProps {
  tasks: AgendaTask[];
  advisors: Advisor[];
  properties: Property[];
  currentAdvisor: Advisor;
  openCreateSignal: number;
  onSaveTask: (
    data: Omit<
      AgendaTask,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

const TASK_TYPES: TaskType[] = [
  'Yer Gösterme',
  'Telefon Araması',
  'Tapu İşlemi',
  'Hatırlatma',
  'Sözleşme',
];

export const AgendaView: React.FC<AgendaViewProps> = ({
  tasks,
  advisors,
  properties,
  currentAdvisor,
  openCreateSignal,
  onSaveTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [filterMode, setFilterMode] = useState<'PENDING' | 'OVERDUE' | 'DONE' | 'ALL'>('PENDING');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [advisorFilter, setAdvisorFilter] = useState<string>('ALL');
  const [editingTask, setEditingTask] = useState<AgendaTask | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  React.useEffect(() => {
    if (openCreateSignal > 0) {
      setEditingTask(null);
      setIsFormOpen(true);
    }
  }, [openCreateSignal]);

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        const diff = daysUntil(t.dueDate);
        if (filterMode === 'PENDING' && t.completed) return false;
        if (filterMode === 'OVERDUE' && (t.completed || diff >= 0)) return false;
        if (filterMode === 'DONE' && !t.completed) return false;
        if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
        if (advisorFilter !== 'ALL' && t.assignedToId !== advisorFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`);
      });
  }, [tasks, filterMode, typeFilter, advisorFilter]);

  const overdueCount = useMemo(
    () => tasks.filter((t) => !t.completed && daysUntil(t.dueDate) < 0).length,
    [tasks]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Ajanda, Görevler & Randevular
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Yer gösterme randevuları, tapu işlemleri ve geri dönüş hatırlatmaları
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setIsFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#C5A028]" />
          Yeni Görev / Randevu
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { key: 'PENDING', label: 'Bekleyenler' },
            { key: 'OVERDUE', label: `Gecikenler (${overdueCount})` },
            { key: 'DONE', label: 'Tamamlananlar' },
            { key: 'ALL', label: 'Tümü' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key as typeof filterMode)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filterMode === tab.key ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Görev Türleri</option>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={advisorFilter}
            onChange={(e) => setAdvisorFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Danışmanlar</option>
            {advisors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              Bu görünümde görev veya randevu bulunmuyor
            </p>
          </div>
        ) : (
          filtered.map((task) => {
            const diff = daysUntil(task.dueDate);
            const isOverdue = !task.completed && diff < 0;

            return (
              <div
                key={task.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isOverdue ? 'bg-red-50/70' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={task.completed ? 'Tamamlanmadı işaretle' : 'Tamamlandı işaretle'}
                    className="mt-0.5 text-slate-400 hover:text-[#0F172A] shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className={`w-5 h-5 ${isOverdue ? 'text-red-500' : ''}`} />
                    )}
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 font-bold text-red-700">
                          <AlertCircle className="w-3.5 h-3.5" />
                          GECİKTİ ({Math.abs(diff)} gün)
                        </span>
                      )}
                      {!task.completed && diff === 0 && (
                        <span className="font-bold text-[#9A7B16]">BUGÜN</span>
                      )}
                      <span className="font-medium text-slate-600">{task.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500">Sorumlu: {task.assignedToName}</span>
                    </div>

                    <p
                      className={`mt-1 text-sm font-semibold ${
                        task.completed
                          ? 'line-through text-slate-400'
                          : isOverdue
                          ? 'text-red-950'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      {task.title}
                    </p>

                    {(task.relatedCustomerName || task.relatedPropertyTitle || task.notes) && (
                      <p className="mt-1 text-xs text-slate-600">
                        {[task.relatedCustomerName, task.relatedPropertyTitle, task.notes]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-8 sm:pl-0">
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      isOverdue ? 'text-red-700' : 'text-slate-700'
                    }`}
                  >
                    {formatDateTR(task.dueDate)} · {task.dueTime}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setIsFormOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      title="Düzenle"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {isFormOpen && (
        <TaskFormModal
          initial={editingTask}
          advisors={advisors}
          properties={properties}
          currentAdvisor={currentAdvisor}
          onClose={() => setIsFormOpen(false)}
          onSave={(data) => {
            onSaveTask(data);
            setIsFormOpen(false);
          }}
        />
      )}
    </div>
  );
};

interface TaskFormModalProps {
  initial: AgendaTask | null;
  advisors: Advisor[];
  properties: Property[];
  currentAdvisor: Advisor;
  onClose: () => void;
  onSave: (
    data: Omit<
      AgendaTask,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => void;
}

const TaskFormModal: React.FC<TaskFormModalProps> = ({
  initial,
  advisors,
  properties,
  currentAdvisor,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [type, setType] = useState<TaskType>(initial?.type ?? 'Yer Gösterme');
  const [dueDate, setDueDate] = useState(
    initial?.dueDate ?? new Date().toISOString().split('T')[0]
  );
  const [dueTime, setDueTime] = useState(initial?.dueTime ?? '14:00');
  const [relatedPropertyId, setRelatedPropertyId] = useState(initial?.relatedPropertyId ?? '');
  const [relatedPropertyTitle, setRelatedPropertyTitle] = useState(
    initial?.relatedPropertyTitle ?? ''
  );
  const [relatedCustomerName, setRelatedCustomerName] = useState(
    initial?.relatedCustomerName ?? ''
  );
  const [assignedToId, setAssignedToId] = useState(initial?.assignedToId ?? currentAdvisor.id);
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const assigned = advisors.find((a) => a.id === assignedToId) ?? currentAdvisor;
    const prop = properties.find((p) => p.id === relatedPropertyId);

    onSave({
      id: initial?.id,
      title: title.trim(),
      type,
      dueDate,
      dueTime,
      relatedPropertyId: relatedPropertyId || undefined,
      relatedPropertyTitle: prop ? prop.title : relatedPropertyTitle.trim() || undefined,
      relatedCustomerName: relatedCustomerName.trim() || undefined,
      assignedToId: assigned.id,
      assignedToName: assigned.name,
      completed: initial?.completed ?? false,
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            {initial ? 'Görevi Düzenle' : 'Yeni Görev / Randevu'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Görev Başlığı *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Oran Rezidans Yer Gösterimi"
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tür</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {TASK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tarih</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Saat</label>
              <input
                type="time"
                required
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Atanan Danışman</label>
              <select
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {advisors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İlgili Müşteri</label>
              <input
                type="text"
                value={relatedCustomerName}
                onChange={(e) => setRelatedCustomerName(e.target.value)}
                placeholder="Müşteri adı"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">İlgili Portföy</label>
            <select
              value={relatedPropertyId}
              onChange={(e) => {
                setRelatedPropertyId(e.target.value);
                const p = properties.find((x) => x.id === e.target.value);
                if (p) setRelatedPropertyTitle(p.title);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">-- Seçiniz (Opsiyonel) --</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notlar</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600"
            >
              İptal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F172A] text-white px-5 py-2 font-semibold hover:bg-slate-800"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
