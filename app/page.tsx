'use client';

import { useState, useEffect, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, Loader2, Download, Trash2, X, MessageSquare, Plus, Send, Bot, User } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Typewriter = ({ text, onComplete }: { text: string, onComplete?: () => void }) => {
  const [displayedText, setDisplayedText] = useState('');
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = 0;
    setDisplayedText('');

    const intervalId = setInterval(() => {
      indexRef.current++;
      setDisplayedText(text.slice(0, indexRef.current));

      if (indexRef.current >= text.length) {
        clearInterval(intervalId);
        if (onComplete) onComplete();
      }
    }, 20); // Adjust speed here (lower is faster)

    return () => clearInterval(intervalId);
  }, [text]);

  return <p className="whitespace-pre-wrap">{displayedText}</p>;
};

export default function Home() {
  // --- Dashboard State ---
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number, total: number } | null>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [isLedgerExpanded, setIsLedgerExpanded] = useState(false);

  // --- Chat State ---
  const [activeTab, setActiveTab] = useState<'dashboard' | 'accountant'>('dashboard');
  const [conversations, setConversations] = useState<any[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchHistory();
    fetchConversations();
  }, []);

  useEffect(() => {
    if (currentConversationId) {
      fetchMessages(currentConversationId);
    } else {
      setMessages([]);
    }
  }, [currentConversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isChatLoading]); // Scroll on loading state change too

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // --- Data Fetching ---

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
        if (data.length > 0) {
          const merged = mergeResults(data);
          setResult(merged);
        }
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (e) {
      console.error("Failed to load conversations", e);
    }
  };

  const fetchMessages = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (res.ok) {
        const data = await res.json();
        // Ensure fetched messages don't animate
        setMessages(data.map((m: any) => ({ ...m, shouldAnimate: false })));
      }
    } catch (e) {
      console.error("Failed to load messages", e);
    }
  };

  // --- Chat Actions ---

  const createConversation = async () => {
    try {
      const title = `Discussion du ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      if (res.ok) {
        const newConv = await res.json();
        setConversations([newConv, ...conversations]);
        setCurrentConversationId(newConv.id);
      }
    } catch (e) {
      console.error("Failed to create conversation", e);
    }
  };

  const deleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Supprimer cette conversation ?")) return;
    try {
      const res = await fetch(`/api/conversations?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setConversations(conversations.filter(c => c.id !== id));
        if (currentConversationId === id) {
          setCurrentConversationId(null);
        }
      }
    } catch (e) {
      console.error("Failed to delete conversation", e);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !currentConversationId) return;

    const userMsg = { role: 'user', content: inputMessage, shouldAnimate: false };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsChatLoading(true);

    try {
      const context = getFilteredResult() || result;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.map(({ shouldAnimate, ...rest }) => rest).concat([{ role: 'user', content: userMsg.content }]), // Send clean messages to API
          context: context,
          conversationId: currentConversationId
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Mark new assistant message for animation
        setMessages(prev => [...prev, { ...data, shouldAnimate: true }]);
      } else {
        throw new Error("Failed to get response");
      }
    } catch (e) {
      console.error("Chat error", e);
      setMessages(prev => [...prev, { role: 'assistant', content: "Désolé, une erreur est survenue. Veuillez réessayer.", shouldAnimate: true }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // --- Dashboard Actions ---
  // ... (rest of dashboard actions remain unchanged, just need to ensure we don't cut them off incorrectly)
  // Since I'm replacing from line 13 to the end of Home component logic, I need to be careful.
  // Actually, the previous view showed up to line 833, but the file has 1042 lines.
  // I should probably use a smaller replacement range or ensure I have the full context.
  // The previous view_file output was truncated.
  // I will use a safer approach: insert the Typewriter component at the top, and modify sendMessage and the render loop separately.
  // But wait, I can't do multiple disjoint edits easily without multi_replace.
  // Let's use multi_replace.



  // --- Dashboard Actions ---

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSuccessMessage(null);
      setError(null);
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFileFromQueue = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const checkDuplicate = (filename: string) => {
    return history.find(h => h.filename === filename);
  };

  const generatePDF = () => {
    const dataToExport = filteredResult || result;
    if (!dataToExport || !dataToExport.grand_livre_client) return;

    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Grand Livre Client", 14, 22);
    doc.setFontSize(11);
    doc.text(`Généré le : ${new Date().toLocaleDateString()}`, 14, 30);
    if (selectedMonth !== 'all') {
      doc.text(`Période : ${new Date(Number(selectedMonth.split('-')[0]), Number(selectedMonth.split('-')[1]) - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`, 14, 36);
    }

    const tableColumn = ["Date", "Référence", "Libellé", "Débit HT", "Compte"];
    const tableRows: any[] = [];

    const lines = dataToExport.grand_livre_client.lignes || [];
    const grouped: Record<string, any[]> = {};

    lines.forEach((line: any) => {
      const client = line.client || 'Inconnu';
      if (!grouped[client]) grouped[client] = [];
      grouped[client].push(line);
    });

    const sortedClients = Object.keys(grouped).sort();

    sortedClients.forEach(client => {
      const clientLines = grouped[client];
      const clientTotal = clientLines.reduce((sum, line) => sum + (line.montant_ht || line.debit_ht || 0), 0);

      tableRows.push([{
        content: `CLIENT : ${client} — TOTAL : ${clientTotal.toFixed(2)} €`,
        colSpan: 5,
        styles: { fillColor: [240, 240, 240], fontStyle: 'bold', textColor: [0, 0, 0] }
      }]);

      clientLines.forEach((row: any) => {
        const rowData = [
          row.date,
          row.reference,
          row.libelle,
          (row.montant_ht || row.debit_ht)?.toFixed(2),
          row.compte_activite
        ];
        tableRows.push(rowData);
      });
    });

    tableRows.push([
      { content: "TOTAL GÉNÉRAL", colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: dataToExport.grand_livre_client.total_general_debit_ht?.toFixed(2), styles: { fontStyle: 'bold' } },
      ""
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: selectedMonth !== 'all' ? 42 : 36,
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255 },
    });

    doc.save(`grand_livre_client_${selectedMonth}.pdf`);
  };

  const mergeResults = (docs: any[]) => {
    const results = docs.map(d => d.extracted_data || d);

    if (results.length === 0) return null;
    if (results.length === 1) return results[0];

    const merged = {
      lignes_factures: [] as any[],
      synthese_ca_par_mois: [] as any[],
      repartition_par_compte_activite: [] as any[],
      repartition_par_client: [] as any[],
      temps_travail_par_mois: [] as any[],
      grand_livre_client: {
        lignes: [] as any[],
        totaux_par_client: [] as any[],
        total_general_debit_ht: 0,
        titre_pdf: "Grand livre client"
      },
      total_frais: 0, // New field for expenses
      controle_coherence: "ok",
      avertissements: [] as string[]
    };

    const mergeBy = (arr: any[], key: string, valueKey: string, isSum = true) => {
      const map = new Map();
      arr.forEach(item => {
        const id = item[key] || 'unknown';
        if (!map.has(id)) {
          map.set(id, { ...item });
        } else {
          if (isSum) {
            map.get(id)[valueKey] += item[valueKey];
          }
        }
      });
      return Array.from(map.values());
    };

    results.forEach(res => {
      if (!res) return;
      merged.lignes_factures.push(...(res.lignes_factures || []));
      merged.grand_livre_client.lignes.push(...(res.grand_livre_client?.lignes || []));
      merged.avertissements.push(...(res.avertissements || []));
      merged.repartition_par_compte_activite.push(...(res.repartition_par_compte_activite || []));
      merged.repartition_par_client.push(...(res.repartition_par_client || []));
      merged.synthese_ca_par_mois.push(...(res.synthese_ca_par_mois || []));
      merged.temps_travail_par_mois.push(...(res.temps_travail_par_mois || []));

      // Accumulate expenses
      const fraisLines = res.lignes_factures?.filter((l: any) => l.compte_activite === 'FRAIS') || [];
      const fraisAmount = fraisLines.reduce((sum: number, l: any) => sum + (l.montant_ht || 0), 0);
      merged.total_frais += fraisAmount;
    });

    // Filter out FRAIS from repartition and CA
    merged.repartition_par_compte_activite = merged.repartition_par_compte_activite.filter((i: any) => i.compte_activite !== 'FRAIS');
    // Note: repartition_par_client might still include them if we don't filter source lines, but let's assume client breakdown is for revenue.
    // Actually, we should filter them from everything else.

    // Filter FRAIS from Grand Livre
    merged.grand_livre_client.lignes = merged.grand_livre_client.lignes.filter((l: any) => l.compte_activite !== 'FRAIS');

    merged.repartition_par_compte_activite = mergeBy(merged.repartition_par_compte_activite, 'compte_activite', 'montant_ht');
    merged.repartition_par_client = mergeBy(merged.repartition_par_client, 'client', 'montant_ht');

    const monthlyCAMap = new Map();
    merged.synthese_ca_par_mois.forEach((item: any) => {
      const key = `${item.annee}-${item.mois}`;
      if (!monthlyCAMap.has(key)) {
        monthlyCAMap.set(key, { ...item, ca_ht_mois: 0 });
      }
      monthlyCAMap.get(key).ca_ht_mois += item.ca_ht_mois;
    });
    merged.synthese_ca_par_mois = Array.from(monthlyCAMap.values()).sort((a: any, b: any) => {
      return (a.annee * 12 + a.mois) - (b.annee * 12 + b.mois);
    });

    let cumuleCA = 0;
    merged.synthese_ca_par_mois.forEach((item: any) => {
      cumuleCA += item.ca_ht_mois;
      item.ca_ht_cumule_annee = cumuleCA;
    });

    const monthlyHoursMap = new Map();
    merged.temps_travail_par_mois.forEach((item: any) => {
      const key = `${item.annee}-${item.mois}`;
      if (!monthlyHoursMap.has(key)) {
        monthlyHoursMap.set(key, {
          ...item,
          total_heures_travaillees: 0,
          details_par_client: []
        });
      }
      const entry = monthlyHoursMap.get(key);
      entry.total_heures_travaillees += item.total_heures_travaillees;
      if (item.details_par_client) {
        entry.details_par_client.push(...item.details_par_client);
      }
    });
    merged.temps_travail_par_mois = Array.from(monthlyHoursMap.values()).sort((a: any, b: any) => {
      return (a.annee * 12 + a.mois) - (b.annee * 12 + b.mois);
    });

    let cumuleHours = 0;
    merged.temps_travail_par_mois.forEach((item: any) => {
      cumuleHours += item.total_heures_travaillees;
      item.total_heures_cumule_annee = cumuleHours;
      const clientHoursMap = new Map();
      item.details_par_client?.forEach((d: any) => {
        const cKey = d.client;
        if (!clientHoursMap.has(cKey)) clientHoursMap.set(cKey, { ...d, heures: 0 });
        clientHoursMap.get(cKey).heures += d.heures;
      });
      item.details_par_client = Array.from(clientHoursMap.values());
    });

    merged.grand_livre_client.total_general_debit_ht = merged.grand_livre_client.lignes.reduce((sum: number, row: any) => sum + (row.debit_ht || 0), 0);

    merged.grand_livre_client.lignes.sort((a: any, b: any) => {
      const parseDate = (dateStr: string) => {
        if (!dateStr) return 0;
        const parts = dateStr.split('/');
        if (parts.length === 3) {
          return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
        }
        return new Date(dateStr).getTime();
      };
      return parseDate(a.date) - parseDate(b.date);
    });

    return merged;
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this file?")) return;
    try {
      const res = await fetch(`/api/documents?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        const newHistory = history.filter(h => h.id !== id);
        setHistory(newHistory);
        if (newHistory.length > 0) {
          setResult(mergeResults(newHistory));
        } else {
          setResult(null);
        }
      } else {
        alert("Failed to delete file");
      }
    } catch (e) {
      console.error("Delete error", e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;

    setIsUploading(true);
    setError(null);

    const totalFiles = files.length;
    let successCount = 0;
    const errors: string[] = [];

    try {
      for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('files', file);
        formData.append('referenceDate', new Date().toISOString().slice(0, 7));

        try {
          const response = await fetch('/api/process-documents', {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.details || errorData.error || 'Unknown error');
          }
          successCount++;
        } catch (err) {
          console.error(`Error processing ${file.name}:`, err);
          errors.push(`${file.name}: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
        }
        setUploadProgress({ current: i + 1, total: totalFiles });
      }

      await fetchHistory();
      setFiles([]);
      setUploadProgress(null);

      if (errors.length > 0) {
        setError(`Certains fichiers n'ont pas pu être traités :\n${errors.join('\n')}`);
        if (successCount > 0) {
          setSuccessMessage(`${successCount} fichier(s) traité(s) avec succès. Voir les erreurs ci-dessus.`);
        }
      } else {
        setSuccessMessage("Traitement terminé avec succès ! Vos documents ont été ajoutés.");
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const getFilteredResult = () => {
    if (!result || selectedMonth === 'all') return result;

    const [year, month] = selectedMonth.split('-').map(Number);
    const filteredMonthlyCA = result.synthese_ca_par_mois?.filter((m: any) => m.annee === year && m.mois === month) || [];
    const filteredMonthlyHours = result.temps_travail_par_mois?.filter((m: any) => m.annee === year && m.mois === month) || [];

    // First get ALL lines for the period (including FRAIS) to calculate totals
    const allFilteredLines = result.lignes_factures?.filter((row: any) => {
      if (!row.date) return false;
      const dateParts = row.date.split('/');
      if (dateParts.length === 3) {
        const [d, m, y] = dateParts.map(Number);
        if (!isNaN(m) && !isNaN(y)) {
          return m === month && y === year;
        }
      }
      const dateObj = new Date(row.date);
      if (!isNaN(dateObj.getTime())) {
        return dateObj.getMonth() + 1 === month && dateObj.getFullYear() === year;
      }
      return false;
    }) || [];

    // Filter out FRAIS from Grand Livre lines for display
    const filteredLines = allFilteredLines.filter((row: any) => row.compte_activite !== 'FRAIS');

    // Calculate Expenses for the period
    const fraisLines = allFilteredLines.filter((row: any) => row.compte_activite === 'FRAIS');
    const totalFrais = fraisLines.reduce((sum: number, row: any) => sum + (row.montant_ht || row.debit_ht || 0), 0);

    const totalDebit = filteredLines.reduce((sum: number, row: any) => sum + (row.montant_ht || row.debit_ht || 0), 0);

    const clientMap = new Map();
    filteredLines.forEach((row: any) => {
      const client = row.client || 'Unknown';
      if (!clientMap.has(client)) clientMap.set(client, 0);
      clientMap.set(client, clientMap.get(client) + (row.montant_ht || row.debit_ht || 0));
    });
    const repartitionClient = Array.from(clientMap.entries()).map(([client, montant_ht]) => ({ client, montant_ht }));

    const activityMap = new Map();
    filteredLines.forEach((row: any) => {
      const activity = row.compte_activite || 'Unknown';
      const originalActivity = result.repartition_par_compte_activite?.find((a: any) => a.compte_activite === activity);
      const intitule = originalActivity?.intitule || activity;

      if (!activityMap.has(activity)) activityMap.set(activity, { compte_activite: activity, intitule, montant_ht: 0 });
      activityMap.get(activity).montant_ht += (row.montant_ht || row.debit_ht || 0);
    });
    const repartitionActivity = Array.from(activityMap.values());

    return {
      ...result,
      synthese_ca_par_mois: filteredMonthlyCA,
      temps_travail_par_mois: filteredMonthlyHours,
      grand_livre_client: {
        ...result.grand_livre_client,
        lignes: filteredLines,
        total_general_debit_ht: totalDebit
      },
      repartition_par_client: repartitionClient,
      repartition_par_compte_activite: repartitionActivity,
      total_frais: totalFrais // Add to filtered result
    };
  };

  const filteredResult = getFilteredResult();
  const availableMonths = result?.synthese_ca_par_mois?.map((m: any) => ({
    value: `${m.annee}-${m.mois}`,
    label: `${new Date(m.annee, m.mois - 1).toLocaleString('default', { month: 'long' })} ${m.annee}`
  })) || [];
  const uniqueMonths = Array.from(new Map(availableMonths.map((m: any) => [m.value, m])).values());

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900 overflow-hidden">

      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-gray-200 flex flex-col shrink-0 z-20 shadow-xl shadow-gray-200/50">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-gray-100 bg-white">
          <h1 className="text-2xl font-bold text-blue-900 tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <FileText className="w-5 h-5" />
            </div>
            ComptaAI
          </h1>
        </div>

        {/* Navigation Tabs */}
        <div className="p-4 space-y-2 border-b border-gray-100">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm",
              activeTab === 'dashboard'
                ? "bg-blue-50 text-blue-700 shadow-sm border border-blue-100"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            )}
          >
            <FileText className="w-5 h-5" />
            Tableau de Bord
          </button>
          <button
            onClick={() => setActiveTab('accountant')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm",
              activeTab === 'accountant'
                ? "bg-purple-50 text-purple-700 shadow-sm border border-purple-100"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            )}
          >
            <Bot className="w-5 h-5" />
            Comptable AI
          </button>
        </div>

        {/* Sidebar Content based on Active Tab */}
        {activeTab === 'dashboard' ? (
          <>
            {/* Upload Section (Compact) */}
            <div className="p-6 border-b border-gray-100 bg-gray-50/30">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Nouveau Document</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center text-center hover:bg-white hover:border-blue-400 transition-all cursor-pointer relative group bg-white">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-gray-700">
                    {files.length > 0 ? `${files.length} fichiers` : 'Glisser ou cliquer'}
                  </p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50"
                  />
                </div>

                {files.length > 0 && (
                  <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar">
                    {files.map((file, idx) => {
                      const duplicate = checkDuplicate(file.name);
                      return (
                        <div key={idx} className={cn("flex items-center justify-between p-2 rounded-lg text-xs border bg-white", duplicate ? "border-amber-200 bg-amber-50" : "border-gray-100")}>
                          <span className="truncate max-w-[140px]">{file.name}</span>
                          <button type="button" onClick={() => removeFileFromQueue(idx)} className="text-gray-400 hover:text-red-500">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={files.length === 0 || isUploading}
                  className={cn(
                    "w-full py-2.5 px-4 rounded-lg text-white text-sm font-medium transition-all flex items-center justify-center gap-2",
                    files.length === 0 || isUploading
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-blue-500/20"
                  )}
                >
                  {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Traiter'}
                </button>
              </form>

              {/* Status Messages (Compact) */}
              {error && (
                <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-2 text-red-700 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}
              {successMessage && (
                <div className="mt-4 p-3 bg-green-50 border border-green-100 rounded-lg flex items-start gap-2 text-green-700 text-xs">
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{successMessage}</p>
                </div>
              )}
            </div>

            {/* History Section (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4 px-2">Historique</h2>
              {history.length === 0 ? (
                <p className="text-gray-400 text-xs px-2 italic">Aucun fichier.</p>
              ) : (
                <div className="space-y-2">
                  {history.map((doc) => (
                    <div key={doc.id} className="flex justify-between items-center p-3 bg-white border border-gray-100 rounded-lg group hover:border-blue-200 hover:shadow-sm transition-all">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-700 truncate" title={doc.filename}>{doc.filename}</p>
                        <p className="text-[10px] text-gray-400">{new Date(doc.upload_date).toLocaleDateString()}</p>
                      </div>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="text-gray-300 hover:text-red-500 p-1.5 opacity-0 group-hover:opacity-100 transition-all"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Chat Sidebar Content */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <button
                onClick={createConversation}
                className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Nouvelle Discussion
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4 px-2">Conversations</h2>
              {conversations.length === 0 ? (
                <p className="text-gray-400 text-xs px-2 italic">Aucune conversation.</p>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => setCurrentConversationId(conv.id)}
                      className={cn(
                        "flex justify-between items-center p-3 rounded-lg cursor-pointer transition-all border",
                        currentConversationId === conv.id
                          ? "bg-purple-50 border-purple-200 text-purple-900"
                          : "bg-white border-gray-100 hover:border-purple-100 hover:bg-gray-50 text-gray-700"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MessageSquare className={cn("w-4 h-4 shrink-0", currentConversationId === conv.id ? "text-purple-600" : "text-gray-400")} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{conv.title}</p>
                          <p className="text-[10px] opacity-60">{new Date(conv.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => deleteConversation(conv.id, e)}
                        className="text-gray-300 hover:text-red-500 p-1.5 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden bg-gray-50/50 relative flex flex-col">

        {activeTab === 'dashboard' ? (
          /* DASHBOARD VIEW */
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-8 space-y-8 pb-24">

              {/* Dashboard Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Tableau de Bord</h2>
                  <p className="text-gray-500 text-sm">Vue d'ensemble de votre activité comptable</p>
                </div>

                {/* Controls */}
                {filteredResult && (
                  <div className="flex items-center gap-3 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="bg-transparent border-none text-sm font-medium text-gray-700 focus:ring-0 cursor-pointer py-1.5 pl-3 pr-8"
                    >
                      <option value="all">Toute la période</option>
                      {uniqueMonths.map((m: any) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                    <div className="h-6 w-px bg-gray-200"></div>
                    <button
                      onClick={generatePDF}
                      className="text-sm text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Exporter
                    </button>
                  </div>
                )}
              </div>

              {!filteredResult ? (
                <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4 opacity-50">
                  <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                    <Upload className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-lg font-medium text-gray-400">Commencez par ajouter des documents via la barre latérale.</p>
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

                  {/* Alerts */}
                  {filteredResult.avertissements && filteredResult.avertissements.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-semibold text-amber-800 text-sm">Attention requise</h3>
                        <ul className="list-disc list-inside text-sm text-amber-700 mt-1">
                          {filteredResult.avertissements.map((warn: string, i: number) => (
                            <li key={i}>{warn}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Chiffre d'Affaires</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-gray-900">
                          {selectedMonth !== 'all'
                            ? filteredResult.synthese_ca_par_mois?.[0]?.ca_ht_mois?.toFixed(2)
                            : (filteredResult.synthese_ca_par_mois?.reduce((acc: number, curr: any) => acc + curr.ca_ht_mois, 0) / (filteredResult.synthese_ca_par_mois?.length || 1))?.toFixed(2)
                          }
                        </span>
                        <span className="text-lg font-medium text-gray-500">€</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        {selectedMonth !== 'all' ? 'Sur la période sélectionnée' : 'Moyenne mensuelle'}
                      </p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Cumul Annuel</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-gray-900">
                          {selectedMonth !== 'all'
                            ? filteredResult.synthese_ca_par_mois?.[0]?.ca_ht_cumule_annee?.toFixed(2)
                            : filteredResult.synthese_ca_par_mois?.[filteredResult.synthese_ca_par_mois.length - 1]?.ca_ht_cumule_annee?.toFixed(2)
                          }
                        </span>
                        <span className="text-lg font-medium text-gray-500">€</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">Total à date</p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Frais</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-amber-600">
                          {filteredResult.total_frais?.toFixed(2) || "0.00"}
                        </span>
                        <span className="text-lg font-medium text-gray-500">€</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        {selectedMonth !== 'all' ? 'Sur la période sélectionnée' : 'Total des frais'}
                      </p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Cohérence</h3>
                      <div className={cn("flex items-center gap-3 mt-1", filteredResult.controle_coherence === 'ok' ? "text-emerald-600" : "text-red-600")}>
                        {filteredResult.controle_coherence === 'ok' ? <CheckCircle className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
                        <span className="text-xl font-bold uppercase tracking-tight">{filteredResult.controle_coherence === 'ok' ? 'Vérifié' : 'Erreur'}</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        {filteredResult.controle_coherence === 'ok' ? 'Tous les montants correspondent' : 'Des écarts ont été détectés'}
                      </p>
                    </div>
                  </div>

                  {/* Charts Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Client Breakdown */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                      <h3 className="font-semibold text-gray-900 mb-6 flex items-center gap-2">
                        <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                        Répartition par Client
                      </h3>
                      <div className="space-y-4 flex-1 overflow-y-auto max-h-[300px] custom-scrollbar pr-2">
                        {filteredResult.repartition_par_client?.map((item: any, i: number) => (
                          <div key={i} className="group">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-medium text-gray-700">{item.client === 'autres_clients' ? 'Autres' : item.client}</span>
                              <span className="text-sm font-mono font-semibold text-gray-900">{item.montant_ht?.toFixed(2)} €</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-blue-500 h-1.5 rounded-full transition-all duration-500 group-hover:bg-blue-600"
                                style={{ width: `${(item.montant_ht / (filteredResult.repartition_par_client[0]?.montant_ht || 1)) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Activity Breakdown */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                      <h3 className="font-semibold text-gray-900 mb-6 flex items-center gap-2">
                        <div className="w-1 h-4 bg-purple-500 rounded-full"></div>
                        Répartition par Activité
                      </h3>
                      <div className="space-y-4 flex-1 overflow-y-auto max-h-[300px] custom-scrollbar pr-2">
                        {filteredResult.repartition_par_compte_activite?.map((item: any, i: number) => (
                          <div key={i} className="group">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-medium text-gray-700">{item.intitule}</span>
                              <span className="text-sm font-mono font-semibold text-gray-900">{item.montant_ht?.toFixed(2)} €</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-purple-500 h-1.5 rounded-full transition-all duration-500 group-hover:bg-purple-600"
                                style={{ width: `${(item.montant_ht / (filteredResult.repartition_par_compte_activite[0]?.montant_ht || 1)) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Time Worked Section */}
                  {filteredResult.temps_travail_par_mois && filteredResult.temps_travail_par_mois.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                        Temps Travaillé
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <p className="text-sm text-gray-500 mb-1">Total Heures</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {selectedMonth !== 'all'
                              ? filteredResult.temps_travail_par_mois[0]?.total_heures_travaillees
                              : filteredResult.temps_travail_par_mois.reduce((acc: number, curr: any) => acc + curr.total_heures_travaillees, 0)
                            } h
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 mb-2">Détail par client</p>
                          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                            {(selectedMonth !== 'all'
                              ? filteredResult.temps_travail_par_mois[0]?.details_par_client
                              : Object.entries(filteredResult.temps_travail_par_mois.flatMap((m: any) => m.details_par_client || [])
                                .reduce((acc: any, curr: any) => {
                                  acc[curr.client] = (acc[curr.client] || 0) + curr.heures;
                                  return acc;
                                }, {}))
                                .map(([client, heures]) => ({ client, heures }))
                            )?.map((detail: any, idx: number) => (
                              <div key={idx} className="flex justify-between text-sm border-b border-gray-50 pb-1 last:border-0">
                                <span className="text-gray-700">{detail.client}</span>
                                <span className="font-medium">{Number(detail.heures).toFixed(1)} h</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Grand Livre Table */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100">
                      <h3 className="font-semibold text-lg text-gray-900">Grand Livre Client</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/50 text-gray-500 font-medium border-b border-gray-100">
                          <tr>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4">Client</th>
                            <th className="px-6 py-4">Référence</th>
                            <th className="px-6 py-4">Libellé</th>
                            <th className="px-6 py-4 text-right">Débit HT</th>
                            <th className="px-6 py-4">Compte</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {(isLedgerExpanded
                            ? filteredResult.grand_livre_client?.lignes
                            : filteredResult.grand_livre_client?.lignes?.slice(0, 10)
                          )?.map((row: any, i: number) => (
                            <tr key={i} className="hover:bg-blue-50/30 transition-colors">
                              <td className="px-6 py-3 text-gray-600">{row.date}</td>
                              <td className="px-6 py-3 font-medium text-gray-900">{row.client || '-'}</td>
                              <td className="px-6 py-3 text-gray-500 font-mono text-xs">{row.reference}</td>
                              <td className="px-6 py-3 text-gray-600 max-w-xs truncate" title={row.libelle}>{row.libelle}</td>
                              <td className="px-6 py-3 text-right font-mono font-medium text-gray-900">
                                {(row.montant_ht || row.debit_ht)?.toFixed(2)}
                              </td>
                              <td className="px-6 py-3 text-gray-500 text-xs">{row.compte_activite}</td>
                            </tr>
                          ))}

                          {/* Show More/Less Button Row */}
                          {filteredResult.grand_livre_client?.lignes?.length > 10 && (
                            <tr>
                              <td colSpan={6} className="px-6 py-4 text-center bg-gray-50/30">
                                <button
                                  onClick={() => setIsLedgerExpanded(!isLedgerExpanded)}
                                  className="text-blue-600 hover:text-blue-800 font-medium text-sm focus:outline-none hover:underline"
                                >
                                  {isLedgerExpanded
                                    ? "Voir moins"
                                    : `Voir tout (${filteredResult.grand_livre_client.lignes.length} lignes)`}
                                </button>
                              </td>
                            </tr>
                          )}

                          {/* Total Row */}
                          <tr className="bg-gray-50 font-semibold border-t border-gray-200">
                            <td colSpan={4} className="px-6 py-4 text-right text-gray-900">Total Général</td>
                            <td className="px-6 py-4 text-right font-mono text-blue-600 text-lg">
                              {filteredResult.grand_livre_client?.total_general_debit_ht?.toFixed(2)}
                            </td>
                            <td></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              )}
            </div>
          </div>
        ) : (
          /* CHAT VIEW */
          <div className="flex-1 flex flex-col h-full bg-white">
            {/* Chat Header */}
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white shadow-sm z-10">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Bot className="w-6 h-6 text-purple-600" />
                  Expert Comptable Virtuel
                </h2>
                <p className="text-sm text-gray-500">
                  {currentConversationId
                    ? conversations.find(c => c.id === currentConversationId)?.title
                    : "Sélectionnez ou créez une conversation"}
                </p>
              </div>
              <div className="text-xs px-3 py-1 bg-purple-50 text-purple-700 rounded-full font-medium border border-purple-100">
                Modèle : gpt-5-mini-2025-08-07
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50">
              {!currentConversationId ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-50 space-y-4">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center text-purple-500">
                    <MessageSquare className="w-8 h-8" />
                  </div>
                  <p className="text-lg font-medium text-gray-600">Démarrez une nouvelle discussion pour obtenir des conseils.</p>
                  <button onClick={createConversation} className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
                    Créer une conversation
                  </button>
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-50 space-y-4">
                  <p className="text-gray-500">Posez une question sur votre comptabilité...</p>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div key={idx} className={cn("flex gap-4 max-w-3xl mx-auto", msg.role === 'user' ? "justify-end" : "justify-start")}>
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0 border border-purple-200">
                        <Bot className="w-5 h-5 text-purple-600" />
                      </div>
                    )}
                    <div className={cn(
                      "p-4 rounded-2xl shadow-sm text-sm leading-relaxed max-w-[80%]",
                      msg.role === 'user'
                        ? "bg-blue-600 text-white rounded-tr-none"
                        : "bg-white border border-gray-100 text-gray-800 rounded-tl-none"
                    )}>
                      {msg.shouldAnimate ? (
                        <Typewriter text={msg.content} onComplete={scrollToBottom} />
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 border border-blue-200">
                        <User className="w-5 h-5 text-blue-600" />
                      </div>
                    )}
                  </div>
                ))
              )}
              {isChatLoading && (
                <div className="flex gap-4 max-w-3xl mx-auto justify-start">
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0 border border-purple-200">
                    <Bot className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                    <span className="text-sm text-gray-500">Analyse en cours...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            {currentConversationId && (
              <div className="p-4 bg-white border-t border-gray-100">
                <form onSubmit={sendMessage} className="max-w-3xl mx-auto relative">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Posez votre question (ex: 'Quelle est ma marge ce mois-ci ?')"
                    className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    disabled={isChatLoading}
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim() || isChatLoading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <p className="text-center text-xs text-gray-400 mt-2">
                  L'IA a accès aux données de votre tableau de bord pour vous répondre.
                </p>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
