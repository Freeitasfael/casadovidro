'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Plus,
  CalendarCheck,
  CheckCircle2,
  Phone,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatPhone } from '@/lib/labels';
import { Appointment } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function AgendaPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newDate, setNewDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const res = await api.getAppointments();
      setAppointments(res.appointments || res.data || []);
    } catch (err) {
      console.error('Failed to load appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setFormError(null);
      const created = await api.createAppointment({
        clientName: newClientName,
        phone: newPhone,
        address: newAddress,
        scheduledAt: new Date(newDate).toISOString(),
      });
      // O telefone pode já ser de um cliente cadastrado com outro nome: mostra em quem a visita caiu
      setNotice(
        `Visita agendada para ${created.client?.name || newClientName}.` +
          (created.eventDetails?.calendarSynced ? '' : ' Ela não foi enviada ao Google Agenda.')
      );
      setModalOpen(false);
      setNewClientName('');
      setNewPhone('');
      setNewAddress('');
      setNewDate('');
      await loadAppointments();
    } catch (err: any) {
      setFormError(err.message || 'Falha ao agendar visita');
    } finally {
      setSubmitting(false);
    }
  };

  const answerRequest = async (appt: Appointment, accept: boolean) => {
    const name = appt.client?.name || 'cliente';
    if (!accept && !confirm(`Recusar o pedido de visita de ${name}?`)) return;
    try {
      setBusyId(appt.id);
      setListError(null);
      setNotice(null);
      if (accept) {
        const res = await api.confirmAppointment(appt.id);
        setNotice(
          `Visita de ${name} confirmada. O aviso ao cliente aparece na conversa dele.` +
            (res.eventDetails?.calendarSynced ? '' : ' Ela não foi enviada ao Google Agenda.')
        );
      } else {
        await api.cancelAppointment(appt.id);
        setNotice(`Pedido de ${name} recusado. O cliente não é avisado: fale com ele em Conversas.`);
      }
    } catch (err: any) {
      setListError(err.message || 'Não foi possível responder ao pedido');
    } finally {
      setBusyId(null);
      await loadAppointments();
    }
  };

  // Pedidos esperando resposta vêm primeiro
  const isPending = (a: Appointment) => a.status === 'pending_confirmation';
  const sorted = [...appointments].sort((a, b) => Number(isPending(b)) - Number(isPending(a)));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Agenda de Visitas Técnicas
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Visitas combinadas pela IA no WhatsApp ou cadastradas por você
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setFormError(null);
              setNotice(null);
              setListError(null);
              setModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agendar Nova Visita</span>
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-200 text-xs"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </p>
      )}

      {listError && (
        <p role="alert" className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200 text-xs">
          {listError}
        </p>
      )}

      {/* Appointments List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {appointments.length === 0 ? (
          <div className="col-span-full py-16 text-center glass-panel rounded-2xl border border-slate-800">
            <CalendarIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-300">Nenhuma visita agendada</p>
            <p className="text-xs text-slate-500 mt-1">
              As visitas agendadas automaticamente pelo WhatsApp aparecerão aqui.
            </p>
          </div>
        ) : (
          sorted.map((appt) => (
            <div
              key={appt.id}
              className="glass-card rounded-2xl p-4 sm:p-5 border border-slate-800 space-y-3 hover:border-blue-500/30 transition-all"
            >
              <div className="flex items-center justify-between">
                <StatusBadge status={appt.status} />
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  {appt.durationMinutes} min
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white break-words">{appt.client?.name || 'Cliente'}</h4>
                {appt.client?.phone && (
                  <a
                    href={`tel:+${appt.client.phone.replace(/\D/g, '')}`}
                    className="min-h-11 lg:min-h-0 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1.5 lg:mt-1"
                  >
                    <Phone className="w-3.5 h-3.5 text-cyan-400" />
                    {formatPhone(appt.client.phone)}
                  </a>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
                <div className="flex items-start gap-2 text-slate-300">
                  <CalendarCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span className="font-semibold text-cyan-200">
                    {new Date(appt.scheduledAt).toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: '2-digit',
                      month: 'long',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(appt.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir no mapa"
                  className="min-h-11 lg:min-h-0 flex items-center gap-2 text-slate-300 hover:text-white"
                >
                  <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="line-clamp-2 underline decoration-slate-600 underline-offset-2">{appt.address}</span>
                </a>
              </div>

              {isPending(appt) && (
                <div className="pt-3 border-t border-slate-800/80 space-y-2">
                  <p className="text-[11px] text-slate-400">
                    Pedido feito na conversa. Ao confirmar, o cliente é avisado pelo WhatsApp.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => answerRequest(appt, true)}
                      className="flex-1 min-h-11 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold text-xs cursor-pointer"
                    >
                      Confirmar visita
                    </button>
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => answerRequest(appt, false)}
                      className="min-h-11 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-300 text-xs cursor-pointer"
                    >
                      Recusar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* New Appointment Modal */}
      {modalOpen && (
        <Modal title="Agendar visita técnica" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleCreateAppointment} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Nome do Cliente</label>
              <input
                type="text"
                required
                placeholder="Ex: Carlos Oliveira"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">WhatsApp / Telefone</label>
              <input
                type="text"
                required
                inputMode="tel"
                autoComplete="off"
                placeholder="Ex: 34 98888-7777"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Endereço da Medição</label>
              <input
                type="text"
                required
                placeholder="Rua, número, bairro, cidade"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Data e Hora</label>
              <input
                type="datetime-local"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            {formError && (
              <p role="alert" className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200">
                {formError}
              </p>
            )}

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2 [&>button]:flex-1 sm:[&>button]:flex-none">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30"
              >
                {submitting ? 'Salvando...' : 'Confirmar Visita'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
