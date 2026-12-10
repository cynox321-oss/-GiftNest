import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  CalendarDays,
  CalendarHeart,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Download,
  FileText,
  Gift,
  Heart,
  History,
  Info,
  LayoutDashboard,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Share2,
  ExternalLink,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from "lucide-react";

import "./App.css";
import { db } from "./database/db";
import { giftCatalog, catalogCategories, scoreCatalogGift, getCatalogProductSearchUrl } from "./data/catalog";
import { getPeople, addPerson, updatePerson, archivePerson, restorePerson } from "./services/peopleService";
import { getAllOccasions, addOccasion, updateOccasion, archiveOccasion, getNextOccurrence } from "./services/occasionService";
import { getAllGifts, addGift, updateGift, changeGiftStatus, archiveGift } from "./services/giftService";
import { getOverallBudgetSummary, getPersonBudgetSummary, getOccasionBudgetSummary } from "./services/budgetService";
import { getDueReminders, markReminderHandled } from "./services/reminderService";
import { createBackup, downloadJson, exportCsv, restoreBackup, clearAllData } from "./services/backupService";
import { fetchLinkPreview } from "./services/linkPreviewService";

const EMPTY_PERSON = {
  name: "", relationship: "Family", birthday: "", budget: "", interests: "",
  likes: "", dislikes: "", sizes: "", notes: "",
};
const EMPTY_OCCASION = {
  personId: "", title: "", date: "", recurrence: "none", budget: "", leadTimeDays: "14", notes: "",
};
const EMPTY_GIFT = {
  personId: "", occasionId: "", title: "", estPrice: "", link: "", imageUrl: "", store: "",
  priority: "3", tags: "", notes: "", status: "Idea",
};
const RELATIONSHIPS = ["Family", "Friend", "Colleague", "Client", "Partner"];
const NAV_ITEMS = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "people", label: "People", icon: Users },
  { id: "occasions", label: "Occasions", icon: CalendarHeart },
  { id: "discover", label: "Discover gifts", icon: Sparkles },
  { id: "budget", label: "Budget", icon: Wallet },
  { id: "history", label: "Gift history", icon: History },
  { id: "reminders", label: "Reminders", icon: Bell },
];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value, options = {}) {
  if (!value) return "Date not set";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", ...options });
}

function daysUntil(date) {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date - start) / 86400000);
}

function money(value, currency = "INR") {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency", currency, maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  } catch {
    return `${currency} ${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
  }
}

function nextDateFor(occasion) {
  return getNextOccurrence(occasion, new Date());
}

function personNameById(people, id) {
  return people.find((person) => person.id === id)?.name || "Unknown person";
}

function occasionNameById(occasions, id) {
  return occasions.find((occasion) => occasion.id === id)?.title || "No occasion";
}

function useToast() {
  const [toast, setToast] = useState("");
  const timeoutRef = useRef(null);
  const showToast = useCallback((message) => {
    setToast(message);
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setToast(""), 3200);
  }, []);
  useEffect(() => () => {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
  }, []);
  return [toast, showToast];
}

function Badge({ children, tone = "neutral" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function SectionTitle({ eyebrow, title, description, action }) {
  return (
    <div className="section-title-row">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ icon: Icon = Gift, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon"><Icon size={22} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note, tone = "peach" }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon stat-${tone}`}><Icon size={19} /></div>
      <div className="stat-content">
        <span>{label}</span>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
    </div>
  );
}

function ProgressBar({ value, max, tone = "accent" }) {
  const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return <div className="progress-track"><div className={`progress-fill progress-${tone}`} style={{ width: `${percentage}%` }} /></div>;
}

function Modal({ title, eyebrow, description, onClose, children, size = "normal" }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-card modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {description && <p className="modal-description">{description}</p>}
        {children}
      </section>
    </div>
  );
}

function FormField({ label, children, hint, className = "" }) {
  return <label className={`form-field ${className}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function App() {
  const [page, setPage] = useState("dashboard");
  const [dark, setDark] = useState(() => localStorage.getItem("giftnest-theme") === "dark");
  const [currency, setCurrency] = useState("INR");
  const [people, setPeople] = useState([]);
  const [archivedPeople, setArchivedPeople] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [gifts, setGifts] = useState([]);
  const [overallBudget, setOverallBudget] = useState(null);
  const [personBudgets, setPersonBudgets] = useState({});
  const [occasionBudgets, setOccasionBudgets] = useState({});
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPersonId, setSelectedPersonId] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, showToast] = useToast();
  const [search, setSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("All ideas");
  const [catalogSort, setCatalogSort] = useState("relevance");
  const [catalogFilterOccasionId, setCatalogFilterOccasionId] = useState("");
  const [searchStatusFilter, setSearchStatusFilter] = useState("All statuses");
  const [searchPersonFilter, setSearchPersonFilter] = useState("All people");
  const [searchOccasionFilter, setSearchOccasionFilter] = useState("All occasions");
  const [searchPriceFilter, setSearchPriceFilter] = useState("Any price");
  const [searchSort, setSearchSort] = useState("recent");
  const [catalogPriceBand, setCatalogPriceBand] = useState("Any price");
  const [dismissedCatalogIds, setDismissedCatalogIds] = useState([]);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogPersonId, setCatalogPersonId] = useState("");
  const [catalogOccasionId, setCatalogOccasionId] = useState("");
  const [catalogSaveStatus, setCatalogSaveStatus] = useState("Idea");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const [personForm, setPersonForm] = useState(EMPTY_PERSON);
  const [occasionForm, setOccasionForm] = useState(EMPTY_OCCASION);
  const [giftForm, setGiftForm] = useState(EMPTY_GIFT);
  const [statusForm, setStatusForm] = useState({ actualPrice: "", boughtDate: localDateKey(), givenDate: localDateKey(), orderNumber: "", reaction: "", refundAmount: "", returnReason: "" });
  const [giftPreview, setGiftPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const refreshData = useCallback(async () => {
    const [loadedPeople, allPeople, loadedOccasions, loadedGifts, budget, settingRecords, due] = await Promise.all([
      getPeople(), getPeople({ includeArchived: true }), getAllOccasions(), getAllGifts(), getOverallBudgetSummary(), db.settings.toArray(), getDueReminders(),
    ]);
    setPeople(loadedPeople);
    setArchivedPeople(allPeople.filter((person) => person.archived));
    setOccasions(loadedOccasions);
    setGifts(loadedGifts);
    setOverallBudget(budget);
    const personBudgetRows = await Promise.all(loadedPeople.map(async (person) => [person.id, await getPersonBudgetSummary(person.id)]));
    const occasionBudgetRows = await Promise.all(loadedOccasions.map(async (occasion) => [occasion.id, await getOccasionBudgetSummary(occasion.id)]));
    setPersonBudgets(Object.fromEntries(personBudgetRows));
    setOccasionBudgets(Object.fromEntries(occasionBudgetRows));
    const settings = Object.fromEntries(settingRecords.map((item) => [item.key, item.value]));
    if (settings.currency) setCurrency(settings.currency);
    if (settings.theme) {
      setDark(settings.theme === "dark");
      localStorage.setItem("giftnest-theme", settings.theme);
    }
    setNotificationsEnabled(Boolean(settings.notificationsEnabled));
    if (settings.notificationsEnabled && "Notification" in window && Notification.permission === "granted") {
      for (const reminder of due) {
        const notificationKey = `giftnest-notified-${reminder.id}`;
        if (sessionStorage.getItem(notificationKey)) continue;
        try {
          new Notification(reminder.title, { body: reminder.body, icon: "/icons/icon-192.png" });
          sessionStorage.setItem(notificationKey, "1");
        } catch {
          // In-app reminders remain visible if the browser blocks native notification display.
        }
      }
    }
    setReminders(due);
    setSelectedPersonId((current) => current && loadedPeople.some((person) => person.id === current) ? current : loadedPeople[0]?.id ?? null);
  }, []);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate React state from IndexedDB on app start.
    refreshData().catch((error) => {
      console.error("GiftNest could not load local data:", error);
      if (active) showToast("GiftNest couldn't load its local data. Try refreshing.");
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [refreshData, showToast]);

  useEffect(() => {
    localStorage.setItem("giftnest-theme", dark ? "dark" : "light");
    db.settings.put({ key: "theme", value: dark ? "dark" : "light", updatedAt: new Date().toISOString() }).catch(() => {});
  }, [dark]);

  useEffect(() => {
    const onShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector(".top-search input")?.focus();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  const selectedPerson = people.find((person) => person.id === selectedPersonId) || null;

  const upcoming = useMemo(() => occasions.map((occasion) => {
    const date = nextDateFor(occasion);
    return { ...occasion, nextDate: date, daysLeft: daysUntil(date), personName: personNameById(people, occasion.personId) };
  }).filter((item) => item.daysLeft >= 0).sort((a, b) => a.nextDate - b.nextDate), [occasions, people]);

  const dashboardGifts = gifts.slice().sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const recentGifts = dashboardGifts.slice(0, 5);
  const dashboardUpcoming = upcoming.filter((item) => item.daysLeft <= 30);
  const ideaCount = gifts.filter((gift) => ["Idea", "Shortlisted"].includes(gift.status)).length;
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const occasionIdsThisMonth = new Set(occasions.filter((occasion) => {
    const [occasionYear, occasionMonth] = occasion.date.split("-").map(Number);
    if (occasion.recurrence === "monthly") return true;
    if (occasion.recurrence === "yearly") return occasionMonth - 1 === currentMonth;
    return occasionYear === currentYear && occasionMonth - 1 === currentMonth;
  }).map((occasion) => occasion.id));
  const thisMonthSpent = gifts.filter((gift) => occasionIdsThisMonth.has(gift.occasionId) && ["Bought", "Given", "Returned"].includes(gift.status)).reduce((sum, gift) => sum + (Number(gift.actualPrice) || 0) - (gift.status === "Returned" ? (Number(gift.refundAmount) || 0) : 0), 0);

  const needsAttention = upcoming.filter((occasion) => {
    if (occasion.daysLeft > 14) return false;
    const eventGifts = gifts.filter((gift) => gift.occasionId === occasion.id);
    const budget = occasionBudgets[occasion.id];
    return eventGifts.length === 0 || Boolean(budget?.overBudget) || (!budget?.hasBudget && Boolean(personBudgets[occasion.personId]?.overBudget));
  }).slice(0, 4);

  const filteredCatalog = useMemo(() => {
    const queryText = catalogQuery.trim().toLowerCase();
    const person = people.find((item) => item.id === Number(catalogPersonId)) || selectedPerson;
    const occasion = occasions.find((item) => item.id === Number(catalogFilterOccasionId)) || null;
    const budget = occasion?.budget || person?.budget || 0;
    let items = giftCatalog.filter((gift) => {
      if (dismissedCatalogIds.includes(gift.id)) return false;
      if (catalogCategory !== "All ideas" && gift.category !== catalogCategory) return false;
      if (catalogPriceBand === "Under ₹500" && gift.estPrice >= 500) return false;
      if (catalogPriceBand === "₹500–₹1,000" && (gift.estPrice < 500 || gift.estPrice > 1000)) return false;
      if (catalogPriceBand === "₹1,000–₹2,500" && (gift.estPrice < 1000 || gift.estPrice > 2500)) return false;
      if (catalogPriceBand === "₹2,500+" && gift.estPrice < 2500) return false;
      if (queryText && !`${gift.title} ${gift.description} ${gift.category} ${gift.tags.join(" ")}`.toLowerCase().includes(queryText)) return false;
      if (budget > 0 && gift.estPrice > budget) return false;
      return true;
    }).map((gift) => ({ ...gift, ...scoreCatalogGift(gift, person, occasion, budget) }));
    if (catalogSort === "price-low") items = items.sort((a, b) => a.estPrice - b.estPrice);
    else if (catalogSort === "price-high") items = items.sort((a, b) => b.estPrice - a.estPrice);
    else items = items.sort((a, b) => b.score - a.score || a.estPrice - b.estPrice);
    return items;
  }, [catalogQuery, catalogCategory, catalogSort, catalogPersonId, catalogFilterOccasionId, catalogPriceBand, dismissedCatalogIds, people, occasions, selectedPerson]);

  const searchResults = useMemo(() => {
    const value = search.trim().toLowerCase();
    let results = gifts.filter((gift) => {
      const person = personNameById(people, gift.personId);
      const occasion = occasionNameById(occasions, gift.occasionId);
      const matchesText = !value || `${gift.title} ${gift.notes || ""} ${(gift.tags || []).join(" ")} ${person} ${occasion} ${gift.status}`.toLowerCase().includes(value);
      const matchesStatus = searchStatusFilter === "All statuses" || gift.status === searchStatusFilter;
      const matchesPerson = searchPersonFilter === "All people" || gift.personId === Number(searchPersonFilter);
      const matchesOccasion = searchOccasionFilter === "All occasions" || gift.occasionId === Number(searchOccasionFilter);
      const price = Number(gift.actualPrice ?? gift.estPrice) || 0;
      const matchesPrice = searchPriceFilter === "Any price" ||
        (searchPriceFilter === "Under ₹500" && price < 500) ||
        (searchPriceFilter === "₹500–₹1,000" && price >= 500 && price <= 1000) ||
        (searchPriceFilter === "₹1,000–₹2,500" && price > 1000 && price <= 2500) ||
        (searchPriceFilter === "₹2,500+" && price > 2500);
      return matchesText && matchesStatus && matchesPerson && matchesOccasion && matchesPrice;
    });
    if (searchSort === "price-low") results = results.sort((a, b) => Number(a.actualPrice ?? a.estPrice) - Number(b.actualPrice ?? b.estPrice));
    else if (searchSort === "price-high") results = results.sort((a, b) => Number(b.actualPrice ?? b.estPrice) - Number(a.actualPrice ?? a.estPrice));
    else if (searchSort === "priority") results = results.sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0));
    else results = results.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    return results;
  }, [search, gifts, people, occasions, searchStatusFilter, searchPersonFilter, searchOccasionFilter, searchPriceFilter, searchSort]);

  const historyGifts = gifts.filter((gift) => ["Given", "Returned"].includes(gift.status)).sort((a, b) => (b.givenDate || b.returnedDate || "").localeCompare(a.givenDate || a.returnedDate || ""));

  const goTo = (id) => {
    setPage(id);
    setSearch("");
  };

  const openPersonModal = (person = null) => {
    setPersonForm(person ? {
      name: person.name || "", relationship: person.relationship || "Family", birthday: person.birthday || "",
      budget: person.budget ?? "", interests: (person.interests || []).join(", "), likes: person.likes || "",
      dislikes: person.dislikes || "", sizes: person.sizes || "", notes: person.notes || "",
    } : EMPTY_PERSON);
    setModal({ type: "person", person });
  };

  const openOccasionModal = (occasion = null, personId = selectedPersonId) => {
    setOccasionForm(occasion ? {
      personId: String(occasion.personId), title: occasion.title, date: occasion.date,
      recurrence: occasion.recurrence || "none", budget: occasion.budget ?? "",
      leadTimeDays: occasion.leadTimeDays || 14, notes: occasion.notes || "",
    } : { ...EMPTY_OCCASION, personId: personId ? String(personId) : "" });
    setModal({ type: "occasion", occasion });
  };

  const openGiftModal = (gift = null, personId = selectedPersonId, occasionId = "") => {
    setGiftForm(gift ? {
      personId: String(gift.personId), occasionId: gift.occasionId ? String(gift.occasionId) : "",
      title: gift.title, estPrice: gift.estPrice ?? "", link: gift.link || "", imageUrl: gift.imageUrl || "", store: gift.store || "",
      priority: String(gift.priority || 3), tags: (gift.tags || []).join(", "), notes: gift.notes || "", status: gift.status || "Idea",
    } : { ...EMPTY_GIFT, personId: personId ? String(personId) : "", occasionId: occasionId ? String(occasionId) : "" });
    setGiftPreview(null);
    setPreviewLoading(false);
    setModal({ type: "gift", gift });
  };

  const openStatusModal = (gift, nextStatus) => {
    setStatusForm({
      actualPrice: gift.actualPrice ?? gift.estPrice ?? "", boughtDate: localDateKey(), givenDate: localDateKey(),
      orderNumber: gift.orderNumber || "", reaction: gift.reaction || "", refundAmount: gift.actualPrice ?? "", returnReason: "",
    });
    setModal({ type: "status", gift, nextStatus });
  };

  const openSuggestionSave = (item) => {
    if (!people.length) {
      showToast("Add a person before saving a gift idea.");
      goTo("people");
      return;
    }
    setCatalogPersonId(String(selectedPersonId || people[0].id));
    setCatalogOccasionId("");
    setCatalogSaveStatus("Idea");
    setModal({ type: "suggestion-save", item });
  };

  const savePerson = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...personForm,
        budget: Number(personForm.budget || 0),
        interests: personForm.interests.split(",").map((item) => item.trim()).filter(Boolean),
      };
      const duplicatePerson = people.find((person) => person.id !== modal.person?.id && person.name.toLowerCase() === payload.name.trim().toLowerCase());
      if (!modal.person && duplicatePerson && !window.confirm(`You already have a person named ${payload.name}. Add another anyway?`)) return;
      if (modal.person) await updatePerson(modal.person.id, payload);
      else await addPerson(payload);
      await refreshData();
      setModal(null);
      showToast(modal.person ? "Person details updated." : `${payload.name} added to your people.`);
    } catch (error) {
      showToast(error.message || "Couldn't save this person.");
    }
  };

  const saveOccasion = async (event) => {
    event.preventDefault();
    try {
      const payload = { ...occasionForm, personId: Number(occasionForm.personId), budget: Number(occasionForm.budget || 0), leadTimeDays: Number(occasionForm.leadTimeDays) };
      if (modal.occasion) await updateOccasion(modal.occasion.id, payload);
      else await addOccasion(payload);
      await refreshData();
      setSelectedPersonId(payload.personId);
      setModal(null);
      showToast(modal.occasion ? "Occasion updated." : `${payload.title} added.`);
    } catch (error) {
      showToast(error.message || "Couldn't save this occasion.");
    }
  };

  const previewGiftLink = async () => {
    if (!giftForm.link.trim()) {
      showToast("Paste a product link first.");
      return;
    }
    setPreviewLoading(true);
    setGiftPreview(null);
    try {
      const preview = await fetchLinkPreview(giftForm.link);
      setGiftPreview(preview);
      setGiftForm((current) => ({
        ...current,
        title: current.title.trim() ? current.title : preview.title,
        imageUrl: preview.imageUrl || current.imageUrl,
        store: current.store.trim() ? current.store : preview.store,
        notes: current.notes.trim() ? current.notes : preview.description,
      }));
      showToast("Link details found. Review them before saving.");
    } catch (error) {
      showToast(error.message || "Couldn't fetch link details. Fill in manually.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const saveGift = async (event) => {
    event.preventDefault();
    try {
      const personId = Number(giftForm.personId);
      const occasionId = giftForm.occasionId ? Number(giftForm.occasionId) : null;
      const payload = {
        ...giftForm,
        personId,
        occasionId,
        imageUrl: giftForm.imageUrl || "",
        estPrice: Number(giftForm.estPrice || 0),
        priority: Number(giftForm.priority),
        tags: giftForm.tags.split(",").map((item) => item.trim()).filter(Boolean),
      };
      if (!Number.isFinite(payload.estPrice) || payload.estPrice < 0) throw new Error("Enter a valid estimated price.");
      const duplicate = gifts.find((item) => item.personId === personId && item.title.toLowerCase() === payload.title.trim().toLowerCase() && item.id !== modal.gift?.id);
      if (duplicate && !window.confirm(`Possible duplicate: ${duplicate.title} already exists for ${personNameById(people, personId)}. Add it anyway?`)) return;
      {
        const occasion = occasions.find((item) => item.id === occasionId);
        const person = people.find((item) => item.id === personId);
        const occasionBudget = Number(occasion?.budget) || 0;
        const budgetLimit = occasionBudget > 0 ? occasionBudget : Number(person?.budget) || 0;
        if (budgetLimit > 0) {
          const currentPlan = gifts.filter((item) => {
            const inScope = occasionBudget > 0 ? item.occasionId === occasionId : item.personId === personId;
            return item.id !== modal.gift?.id && inScope && ["Idea", "Shortlisted"].includes(item.status);
          }).reduce((sum, item) => sum + (Number(item.estPrice) || 0), 0);
          if (currentPlan + payload.estPrice > budgetLimit && !window.confirm(`This idea puts the plan ${money(currentPlan + payload.estPrice - budgetLimit, currency)} over budget. Add it anyway?`)) return;
        }
      }
      if (modal.gift) await updateGift(modal.gift.id, payload);
      else await addGift(payload);
      await refreshData();
      setSelectedPersonId(personId);
      setModal(null);
      showToast(modal.gift ? "Gift idea updated." : `Idea added for ${personNameById(people, personId)}.`);
    } catch (error) {
      showToast(error.message || "Couldn't save the gift idea.");
    }
  };

  const saveSuggestion = async (event) => {
    event.preventDefault();
    const item = modal.item;
    const personId = Number(catalogPersonId);
    const occasionId = catalogOccasionId ? Number(catalogOccasionId) : null;
    const duplicate = gifts.some((gift) => gift.personId === personId && gift.title.toLowerCase() === item.title.toLowerCase());
    if (duplicate && !window.confirm(`${item.title} is already in this person's list. Add another copy anyway?`)) return;
    try {
      await addGift({
        personId, occasionId, title: item.title, estPrice: item.estPrice,
        imageUrl: item.imageUrl, link: getCatalogProductSearchUrl(item.title),
        store: "Product search", priority: 3, tags: item.tags,
        notes: item.description, source: "suggestion", sourceCatalogId: item.id,
        status: catalogSaveStatus,
      });
      await refreshData();
      setSelectedPersonId(personId);
      setModal(null);
      showToast(catalogSaveStatus === "Shortlisted" ? `Shortlisted for ${personNameById(people, personId)}.` : `Idea added for ${personNameById(people, personId)}.`);
    } catch (error) {
      showToast(error.message || "Couldn't save this suggestion.");
    }
  };

  const applyStatus = async (event) => {
    event.preventDefault();
    const { gift, nextStatus } = modal;
    try {
      const details = {
        actualPrice: statusForm.actualPrice === "" ? undefined : Number(statusForm.actualPrice),
        boughtDate: statusForm.boughtDate,
        givenDate: statusForm.givenDate,
        orderNumber: statusForm.orderNumber,
        reaction: statusForm.reaction,
        refundAmount: statusForm.refundAmount === "" ? undefined : Number(statusForm.refundAmount),
        returnReason: statusForm.returnReason,
      };
      await changeGiftStatus(gift.id, nextStatus, details);
      await refreshData();
      setModal(null);
      showToast(nextStatus === "Given" ? "Gift complete. Added to your history." : `Gift marked as ${nextStatus.toLowerCase()}.`);
    } catch (error) {
      showToast(error.message || "Couldn't update gift status.");
    }
  };

  const archiveRecord = async (kind, record) => {
    const label = kind === "person" ? record.name : kind === "occasion" ? record.title : record.title;
    if (!window.confirm(`Archive “${label}”? You can keep the record in your local backup.`)) return;
    try {
      if (kind === "person") await archivePerson(record.id);
      if (kind === "occasion") await archiveOccasion(record.id);
      if (kind === "gift") await archiveGift(record.id);
      await refreshData();
      showToast(`${label} archived.`);
    } catch (error) {
      showToast(error.message || "Couldn't archive this item.");
    }
  };

  const sharePersonList = async (person) => {
    const personOccasions = occasions.filter((occasion) => occasion.personId === person.id);
    const personGiftIdeas = gifts.filter((gift) => gift.personId === person.id);
    const lines = [
      `GiftNest gift list for ${person.name}`,
      personOccasions.length ? `Occasions: ${personOccasions.map((item) => `${item.title} (${formatDate(item.date)})`).join(", ")}` : "Occasions: none added yet",
      "",
      "Gift ideas:",
      ...(personGiftIdeas.length ? personGiftIdeas.map((gift) => `• ${gift.title} — ${gift.status} — ${money(gift.actualPrice ?? gift.estPrice, currency)}`) : ["• No gift ideas added yet"]),
    ];
    const text = lines.join("\n");
    try {
      if (navigator.share) await navigator.share({ title: `GiftNest · ${person.name}`, text });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast("Gift list copied to clipboard.");
      } else {
        showToast("Sharing is not available in this browser.");
      }
    } catch (error) {
      if (error?.name !== "AbortError") showToast("Couldn't share this list.");
    }
  };

  const handleRestorePerson = async (person) => {
    try {
      await restorePerson(person.id);
      await refreshData();
      showToast(`${person.name} restored.`);
    } catch (error) {
      showToast(error.message || "Couldn't restore this person.");
    }
  };

  const toggleTheme = () => setDark((value) => !value);

  const saveSetting = async (key, value) => {
    await db.settings.put({ key, value, updatedAt: new Date().toISOString() });
  };

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      showToast("This browser does not support notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    const enabled = permission === "granted";
    setNotificationsEnabled(enabled);
    await saveSetting("notificationsEnabled", enabled);
    showToast(enabled ? "Browser notifications enabled." : "Notifications remain off. You can still use in-app reminders.");
    if (enabled && reminders.length) {
      try {
        const first = reminders[0];
        new Notification(first.title, { body: first.body, icon: "/icons/icon.svg" });
      } catch {
        // The reminder list remains available in GiftNest if the browser blocks notification display.
      }
    }
  };

  const dismissReminder = async (reminder) => {
    try {
      await markReminderHandled(reminder);
      setReminders((current) => current.filter((item) => item.id !== reminder.id));
      showToast("Reminder dismissed.");
    } catch (error) {
      console.error(error);
      showToast("Couldn't dismiss this reminder.");
    }
  };

  const handleExportJson = async () => {
    try {
      const backup = await createBackup();
      downloadJson(backup);
      showToast("GiftNest backup exported.");
    } catch (error) {
      showToast(error.message || "Export failed.");
    }
  };

  const handleImport = async (event, mode = "merge") => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (mode === "replace" && !window.confirm("Replace all current GiftNest data with this backup? Export a copy first if needed.")) {
        event.target.value = "";
        return;
      }
      const result = await restoreBackup(payload, mode);
      await refreshData();
      showToast(`Backup imported. ${result.people} people and ${result.gifts} gifts processed.`);
    } catch (error) {
      showToast(error.message || "Couldn't read this backup file.");
    } finally {
      event.target.value = "";
    }
  };

  const handleClearData = async () => {
    if (!window.confirm("Clear all GiftNest data from this device? This cannot be undone. Export a backup first.")) return;
    if (!window.confirm("Are you sure? All people, occasions, gifts and settings will be removed.")) return;
    await clearAllData();
    localStorage.removeItem("giftnest-theme");
    setDark(false);
    setCurrency("INR");
    setNotificationsEnabled(false);
    await refreshData();
    showToast("All local GiftNest data cleared.");
  };

  const setFormField = (setter) => (event) => setter((current) => ({ ...current, [event.target.name]: event.target.value }));

  const pageTitle = NAV_ITEMS.find((item) => item.id === page)?.label || (page === "person-detail" ? selectedPerson?.name || "Person" : "Search results");

  // --------------------------------------------------
  // PAGE CONTENT
  // --------------------------------------------------

  const DashboardPage = () => (
    <div className="page-stack">
      <section className="hero-panel">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> YOUR THOUGHTFUL SPACE</div>
          <h1>Make room for<br /><em>meaningful</em> moments.</h1>
          <p>Remember the dates, collect the ideas, and make every gift feel personal.</p>
          <div className="hero-actions">
            <button className="button button-dark" onClick={() => openPersonModal()}><Plus size={16} /> Add a person</button>
            <button className="button button-quiet" onClick={() => goTo("discover")}>Explore gift ideas <ArrowUpRight size={15} /></button>
          </div>
          <div className="hero-footnote"><span className="hero-dot" /> Your plans stay on this device</div>
        </div>
        <div className="hero-visual">
          <div className="hero-orbit orbit-a" />
          <div className="hero-orbit orbit-b" />
          <img src={giftCatalog[8].imageUrl} alt="A thoughtfully wrapped gift" />
          <div className="hero-note"><span>THE ART OF GIVING</span><strong>A little thought<br />goes a long way.</strong></div>
          <span className="hero-star star-one">✳</span><span className="hero-star star-two">✦</span>
        </div>
      </section>

      <div className="stats-grid">
        <StatCard icon={Users} label="People in your circle" value={people.length} note="The people you plan for" tone="peach" />
        <StatCard icon={CalendarDays} label="Upcoming occasions" value={upcoming.length} note="Dates worth remembering" tone="sage" />
        <StatCard icon={Gift} label="Gift ideas" value={ideaCount} note="Ideas and shortlists" tone="gold" />
        <StatCard icon={Wallet} label="Spent this month" value={money(Math.max(0, thisMonthSpent), currency)} note="On this month’s occasions" tone="blue" />
      </div>

      {reminders.length > 0 && <div className="reminder-banner"><div className="reminder-banner-icon"><Bell size={18} /></div><div><strong>{reminders.length} reminder{reminders.length === 1 ? "" : "s"} to review today</strong><p>{reminders[0].title}</p></div><button className="text-action" onClick={() => goTo("reminders")}>Review <ArrowRight size={14} /></button></div>}

      <div className="content-grid dashboard-grid">
        <section className="surface-card upcoming-card">
          <SectionTitle eyebrow="ON THE HORIZON" title="Coming up" description="The next moments to plan for." action={<button className="text-action" onClick={() => goTo("occasions")}>All occasions <ArrowUpRight size={14} /></button>} />
          {dashboardUpcoming.length === 0 ? <EmptyState icon={CalendarHeart} title="Nothing in the next 30 days" description="Add a birthday, celebration or custom occasion to start planning." action={<button className="button button-outline" onClick={() => openOccasionModal()}>Add an occasion <Plus size={14} /></button>} /> : (
            <div className="upcoming-list">{dashboardUpcoming.slice(0, 5).map((item) => (
              <button className="upcoming-item" key={item.id} onClick={() => { setSelectedPersonId(item.personId); goTo("person-detail"); }}>
                <div className="date-tile"><strong>{item.nextDate.getDate()}</strong><span>{item.nextDate.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()}</span></div>
                <div className="upcoming-info"><strong>{item.title}</strong><span>{item.personName}</span></div>
                <div className="upcoming-countdown">{item.daysLeft === 0 ? "Today" : `${item.daysLeft} days`}<small>{item.daysLeft === 0 ? "It's here" : "to go"}</small></div>
                <ChevronRight size={16} className="subtle-chevron" />
              </button>
            ))}</div>
          )}
        </section>

        <section className="surface-card attention-card">
          <SectionTitle eyebrow="A GENTLE NUDGE" title="Needs a little love" description="A quick check on what could use attention." />
          {needsAttention.length === 0 ? <div className="quiet-state"><div className="quiet-state-icon"><CheckCircle2 size={20} /></div><strong>You're all caught up.</strong><p>No urgent gift plans need your attention.</p></div> : <div className="attention-list">{needsAttention.map((item) => {
            const count = gifts.filter((gift) => gift.occasionId === item.id).length;
            return <div className="attention-item" key={item.id}><span className="attention-dot" /><div><strong>{item.personName} · {item.title}</strong><p>{count === 0 ? "No gift ideas yet" : "Budget needs a quick look"} · {item.daysLeft} days left</p></div><button className="icon-quiet" onClick={() => { setSelectedPersonId(item.personId); goTo("person-detail"); }} aria-label="View occasion"><ArrowUpRight size={16} /></button></div>;
          })}</div>}
          <div className="attention-footer"><ShieldCheck size={15} /> No pressure. Just a helpful reminder.</div>
        </section>
      </div>

      <section className="surface-card recent-card">
        <SectionTitle eyebrow="FRESHLY COLLECTED" title="Recent gift ideas" description="Your latest thoughts, all in one place." action={<button className="text-action" onClick={() => goTo("history")}>View history <ArrowUpRight size={14} /></button>} />
        {recentGifts.length === 0 ? <EmptyState icon={Bookmark} title="Your idea list is waiting" description="Save a suggestion or write down the first gift that comes to mind." action={<button className="button button-outline" onClick={() => goTo("discover")}>Find an idea <Sparkles size={14} /></button>} /> : <div className="recent-grid">{recentGifts.map((gift) => <GiftRow key={gift.id} gift={gift} people={people} occasions={occasions} currency={currency} onOpen={() => { setSelectedPersonId(gift.personId); goTo("person-detail"); }} />)}</div>}
      </section>

      <section className="discovery-strip"><div className="discovery-strip-icon"><Sparkles size={19} /></div><div><span>NEED A STARTING POINT?</span><strong>Find an idea that feels like them.</strong><p>Browse a small, curated collection and save something for someone special.</p></div><button className="button button-light" onClick={() => goTo("discover")}>Explore gifts <ArrowRight size={15} /></button></section>
    </div>
  );

  const PeoplePage = () => (
    <div className="page-stack">
      <PageIntro eyebrow="YOUR CIRCLE" title="People who matter." description="Keep the little details that make gift-giving feel personal." action={<button className="button button-dark" onClick={() => openPersonModal()}><Plus size={16} /> Add person</button>} />
      <div className="toolbar-row"><div className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your people..." /></div><span className="result-count">{people.length} {people.length === 1 ? "person" : "people"}</span></div>
      {people.filter((person) => `${person.name} ${person.relationship} ${(person.interests || []).join(" ")}`.toLowerCase().includes(search.toLowerCase())).length === 0 ? <EmptyState icon={Users} title={people.length ? "No people match that search" : "Start with your people"} description="Add the people you'd like to remember and celebrate. Their dates, gift ideas and history will stay together." action={<button className="button button-dark" onClick={() => openPersonModal()}><Plus size={15} /> Add a person</button>} /> : (
        <div className="people-cards-grid">{people.filter((person) => `${person.name} ${person.relationship} ${(person.interests || []).join(" ")}`.toLowerCase().includes(search.toLowerCase())).map((person) => {
          const personOccasions = occasions.filter((item) => item.personId === person.id);
          const personGiftCount = gifts.filter((item) => item.personId === person.id).length;
          const next = personOccasions.map((item) => ({ item, date: nextDateFor(item) })).sort((a, b) => a.date - b.date)[0];
          return <article className="person-profile-card" key={person.id}>
            <div className="person-card-top"><div className="person-monogram">{person.name.slice(0, 1).toUpperCase()}</div><button className="icon-quiet" onClick={() => openPersonModal(person)} aria-label={`Edit ${person.name}`}><Pencil size={15} /></button></div>
            <h3>{person.name}</h3><Badge tone="sage">{person.relationship}</Badge>
            <p className="person-card-note">{person.interests?.length ? person.interests.slice(0, 3).join(" · ") : "Add interests to make suggestions more thoughtful."}</p>
            <div className="person-card-meta"><span><CalendarDays size={14} /> {next ? `${next.item.title} · ${formatDate(localDateKey(next.date))}` : "No upcoming date"}</span><span><Gift size={14} /> {personGiftCount} ideas</span></div>
            <div className="person-card-footer"><button className="text-action" onClick={() => { setSelectedPersonId(person.id); goTo("person-detail"); }}>Open profile <ArrowRight size={14} /></button><button className="icon-quiet danger-quiet" onClick={() => archiveRecord("person", person)} aria-label={`Archive ${person.name}`}><Archive size={15} /></button></div>
          </article>;
        })}</div>
      )}
    </div>
  );

  const PersonDetailPage = () => {
    if (!selectedPerson) return <EmptyState icon={Users} title="Choose a person" description="Select someone from your people list to see their plans." action={<button className="button button-dark" onClick={() => goTo("people")}>Go to people <ArrowRight size={14} /></button>} />;
    const pOccasions = occasions.filter((item) => item.personId === selectedPerson.id).sort((a, b) => nextDateFor(a) - nextDateFor(b));
    const pGifts = gifts.filter((item) => item.personId === selectedPerson.id);
    const summary = personBudgets[selectedPerson.id];
    return <div className="page-stack">
      <button className="back-link" onClick={() => goTo("people")}><ArrowLeft size={15} /> All people</button>
      <section className="profile-hero"><div className="profile-hero-avatar">{selectedPerson.name.slice(0, 1).toUpperCase()}</div><div className="profile-hero-copy"><div className="eyebrow">PERSONAL GIFT PROFILE</div><h1>{selectedPerson.name}</h1><p>{selectedPerson.relationship}{selectedPerson.birthday ? ` · Birthday ${formatDate(selectedPerson.birthday, { year: "numeric" })}` : " · Birthday not added"}</p></div><div className="profile-hero-actions"><button className="button button-outline" onClick={() => sharePersonList(selectedPerson)}><Share2 size={14} /> Share list</button><button className="button button-outline" onClick={() => openPersonModal(selectedPerson)}><Pencil size={14} /> Edit profile</button><button className="button button-dark" onClick={() => openGiftModal(null, selectedPerson.id)}><Plus size={15} /> Add gift</button></div></section>
      <div className="stats-grid stats-three"><StatCard icon={CalendarDays} label="Occasions" value={pOccasions.length} note="Special dates" tone="sage" /><StatCard icon={Gift} label="Gift ideas" value={pGifts.length} note="Across all occasions" tone="peach" /><StatCard icon={Wallet} label="Budget remaining" value={summary?.hasBudget ? money(summary.remaining, currency) : "Not set"} note={summary?.hasBudget && summary.overBudget ? "Over budget" : "Available planning room"} tone="gold" /></div>
      <section className="surface-card"><SectionTitle eyebrow="THE DATES TO REMEMBER" title="Occasions" action={<button className="button button-outline button-small" onClick={() => openOccasionModal(null, selectedPerson.id)}><Plus size={14} /> Add occasion</button>} />{pOccasions.length === 0 ? <EmptyState icon={CalendarHeart} title="No occasions yet" description="Add a birthday, anniversary or another date worth celebrating." action={<button className="button button-outline" onClick={() => openOccasionModal(null, selectedPerson.id)}>Add an occasion <Plus size={14} /></button>} /> : <div className="occasion-list">{pOccasions.map((occasion) => <OccasionRow key={occasion.id} occasion={occasion} person={selectedPerson} budget={occasionBudgets[occasion.id]} currency={currency} onEdit={() => openOccasionModal(occasion)} onArchive={() => archiveRecord("occasion", occasion)} />)}</div>}</section>
      <section className="surface-card"><SectionTitle eyebrow="IDEAS WITH THEIR NAME ON THEM" title="Gift list" action={<button className="button button-dark button-small" onClick={() => openGiftModal(null, selectedPerson.id)}><Plus size={14} /> Add idea</button>} /><GiftList gifts={pGifts} people={people} occasions={occasions} currency={currency} onEdit={(gift) => openGiftModal(gift)} onStatus={openStatusModal} onArchive={(gift) => archiveRecord("gift", gift)} onDiscover={() => { setCatalogPersonId(String(selectedPerson.id)); goTo("discover"); }} /></section>
      <section className="surface-card"><SectionTitle eyebrow="A NOTE TO FUTURE YOU" title="Gift preferences" /><div className="preference-grid"><Preference label="Interests" value={(selectedPerson.interests || []).join(", ")} /><Preference label="Likes" value={selectedPerson.likes} /><Preference label="Avoid" value={selectedPerson.dislikes} /><Preference label="Sizes" value={selectedPerson.sizes} /><Preference label="Notes" value={selectedPerson.notes} /></div></section>
    </div>;
  };

  const OccasionsPage = () => {
    const sorted = occasions.map((occasion) => ({ ...occasion, nextDate: nextDateFor(occasion), personName: personNameById(people, occasion.personId) })).sort((a, b) => a.nextDate - b.nextDate);
    return <div className="page-stack"><PageIntro eyebrow="DATES THAT MATTER" title="Every reason to celebrate." description="Birthdays, anniversaries, festivals and the moments in between." action={<button className="button button-dark" onClick={() => openOccasionModal()}><Plus size={16} /> Add occasion</button>} />
      {sorted.length === 0 ? <EmptyState icon={CalendarHeart} title="Your calendar is taking shape" description="Add a person and an occasion to start building your gift calendar." action={<button className="button button-dark" onClick={() => openOccasionModal()}>Add occasion <Plus size={14} /></button>} /> : <div className="surface-card"><div className="occasion-list">{sorted.map((occasion) => <OccasionRow key={occasion.id} occasion={occasion} person={{ name: occasion.personName }} budget={occasionBudgets[occasion.id]} currency={currency} onEdit={() => openOccasionModal(occasion)} onArchive={() => archiveRecord("occasion", occasion)} onOpen={() => { setSelectedPersonId(occasion.personId); goTo("person-detail"); }} />)}</div></div>}</div>;
  };

  const DiscoverPage = () => {
    const activePerson = people.find((item) => item.id === Number(catalogPersonId)) || selectedPerson;
    return <div className="page-stack"><PageIntro eyebrow="THE GIFT EDIT" title="A thoughtful place to start." description="A small, hand-picked catalogue to spark an idea. Prices are estimates, not live offers." action={<div className="catalog-count"><Sparkles size={15} /> {giftCatalog.length} ideas to explore</div>} />
      <div className="discover-controls"><div className="search-field"><Search size={16} /><input value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} placeholder="Search by gift, interest or category..." /></div><label className="select-control"><Users size={15} /><select value={catalogPersonId} onChange={(event) => { setCatalogPersonId(event.target.value); setCatalogFilterOccasionId(""); }}><option value="">Choose a person</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label><label className="select-control"><CalendarDays size={15} /><select value={catalogFilterOccasionId} onChange={(event) => setCatalogFilterOccasionId(event.target.value)}><option value="">Any occasion</option>{occasions.filter((item) => !catalogPersonId || item.personId === Number(catalogPersonId)).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label className="select-control"><Wallet size={15} /><select value={catalogPriceBand} onChange={(event) => setCatalogPriceBand(event.target.value)}><option>Any price</option><option>Under ₹500</option><option>₹500–₹1,000</option><option>₹1,000–₹2,500</option><option>₹2,500+</option></select></label><label className="select-control"><ArrowDownUp size={15} /><select value={catalogSort} onChange={(event) => setCatalogSort(event.target.value)}><option value="relevance">Most relevant</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
      {activePerson && <div className="personalization-note"><Sparkles size={16} /><span>Suggestions are tuned for <strong>{activePerson.name}</strong>{activePerson.interests?.length ? ` · ${activePerson.interests.slice(0, 3).join(", ")}` : " · Add interests to make the list more personal."}</span><button className="text-action" onClick={() => { setSelectedPersonId(activePerson.id); goTo("person-detail"); }}>Edit profile <ArrowUpRight size={13} /></button></div>}
      <div className="category-tabs">{catalogCategories.map((item) => <button key={item} className={catalogCategory === item ? "category-tab active" : "category-tab"} onClick={() => setCatalogCategory(item)}>{item}</button>)}</div>
      {filteredCatalog.length === 0 ? <EmptyState icon={Search} title="No suggestions match" description="Try a wider price range, another category or clear your search." action={<button className="button button-outline" onClick={() => { setCatalogQuery(""); setCatalogCategory("All ideas"); setCatalogFilterOccasionId(""); setCatalogPriceBand("Any price"); setDismissedCatalogIds([]); }}>Reset filters <X size={14} /></button>} /> : <div className="catalog-grid">{filteredCatalog.map((item) => { const recipientId = Number(catalogPersonId) || selectedPersonId; const alreadySaved = gifts.some((gift) => gift.sourceCatalogId === item.id && (!recipientId || gift.personId === recipientId)); return <article className="catalog-card" key={item.id}><div className="catalog-image-wrap"><img src={item.imageUrl} alt={item.title} loading="lazy"/><Badge tone="dark">{item.category}</Badge><span className="catalog-price">{money(item.estPrice, currency)} <small>approx.</small></span></div><div className="catalog-card-body"><h3>{item.title}</h3><p>{item.description}</p><div className="tag-list">{item.tags.slice(0, 3).map((tag) => <span key={tag}>#{tag}</span>)}</div><div className="catalog-card-footer"><span className="match-label">{item.interestMatch ? "Matches an interest" : item.score >= 3 ? "Good match" : "A fresh idea"}</span><a className="catalog-search-link" href={getCatalogProductSearchUrl(item.title)} target="_blank" rel="noopener noreferrer" aria-label={`Search products for ${item.title}`}><ExternalLink size={12}/> Search</a><button className={`button ${alreadySaved ? "button-outline" : "button-dark"} button-small`} disabled={alreadySaved} onClick={() => openSuggestionSave(item)}>{alreadySaved ? <><Check size={14}/> Saved</> : <><Plus size={14}/> Save idea</>}</button></div><button className="catalog-dismiss" onClick={() => setDismissedCatalogIds((current) => [...current, item.id])}>Not for me</button></div></article>; })}</div>}
      <p className="catalog-disclaimer"><Info size={14} /> GiftNest catalogue prices are approximate reference amounts. The product-search link opens a general search, not a verified live listing.</p>
    </div>;
  };

  const BudgetPage = () => {
    const summary = overallBudget || { budget: 0, planned: 0, committed: 0, spent: 0, remaining: null, hasBudget: false };
    return <div className="page-stack"><PageIntro eyebrow="MONEY, THOUGHTFULLY PLANNED" title="A clear view of your giving." description="Keep your gift plans realistic with planned, committed and actual spending in one place." />
      <section className="budget-hero"><div className="budget-hero-main"><span>TOTAL GIFT BUDGET</span><strong>{summary.hasBudget ? money(summary.budget, currency) : "Not set"}</strong><p>{summary.hasBudget ? "Across the budgets you've added." : "Add a person or occasion budget to start tracking."}</p></div><div className="budget-hero-stats"><div><span>Spent</span><strong>{money(summary.spent, currency)}</strong></div><div><span>Committed</span><strong>{money(summary.committed, currency)}</strong></div><div><span>Available</span><strong className={summary.overBudget ? "text-danger" : ""}>{summary.hasBudget ? money(summary.remaining, currency) : "—"}</strong></div></div>{summary.hasBudget && <ProgressBar value={summary.spent + summary.committed} max={summary.budget} tone={summary.overBudget ? "danger" : "accent"} />}</section>
      <div className="stats-grid stats-three"><StatCard icon={Bookmark} label="Planned" value={money(summary.planned, currency)} note="Ideas and shortlists" tone="peach"/><StatCard icon={ShoppingBag} label="Committed" value={money(summary.committed, currency)} note="Shortlisted gifts" tone="gold"/><StatCard icon={CheckCircle2} label="Actual spent" value={money(summary.spent, currency)} note="Purchases after refunds" tone="sage"/></div>
      <section className="surface-card"><SectionTitle eyebrow="BY OCCASION" title="Where the budget goes" description="Each occasion has its own plan and spending picture." />{occasions.length === 0 ? <EmptyState icon={Wallet} title="No occasion budgets yet" description="Add an occasion budget to see how your plans are distributed." action={<button className="button button-outline" onClick={() => openOccasionModal()}>Add occasion <Plus size={14}/></button>}/> : <div className="budget-breakdown">{occasions.map((occasion) => { const budget = occasionBudgets[occasion.id] || {}; const person = personNameById(people, occasion.personId); return <div className="budget-row" key={occasion.id}><div className="budget-row-heading"><div><strong>{occasion.title}</strong><span>{person}</span></div><div className="budget-row-values"><strong>{budget.hasBudget ? money(budget.spent + budget.committed, currency) : money(budget.spent || 0, currency)}</strong><span>{budget.hasBudget ? `of ${money(budget.budget, currency)}` : "No budget set"}</span></div></div>{budget.hasBudget ? <ProgressBar value={budget.spent + budget.committed} max={budget.budget} tone={budget.overBudget ? "danger" : "accent"}/> : <div className="no-budget-line">Add a budget to track this occasion.</div>}</div>; })}</div>}</section>
      <section className="surface-card"><SectionTitle eyebrow="BY PERSON" title="Personal budgets" />{people.length === 0 ? <p className="muted-copy">Add people to see their budget summaries.</p> : <div className="budget-people-grid">{people.map((person) => { const budget = personBudgets[person.id]; return <div className="budget-person-card" key={person.id}><div className="person-monogram small-monogram">{person.name.slice(0, 1).toUpperCase()}</div><div className="budget-person-name"><strong>{person.name}</strong><span>{budget?.hasBudget ? `${money(budget.spent + budget.committed, currency)} planned against ${money(budget.budget, currency)}` : "No budget set"}</span></div>{budget?.overBudget && <Badge tone="danger">Over budget</Badge>}</div>; })}</div>}</section>
    </div>;
  };

  const HistoryPage = () => <div className="page-stack"><PageIntro eyebrow="THE THOUGHT BEHIND THE GIFT" title="A little history." description="Remember what you gave, when you gave it, and how it was received." />{historyGifts.length === 0 ? <EmptyState icon={History} title="Your gift history starts with a moment" description="When you mark a purchase as given, it will be saved here for next time." action={<button className="button button-dark" onClick={() => goTo("people")}>Browse people <Users size={14}/></button>}/> : <section className="surface-card"><div className="history-list">{historyGifts.map((gift) => <div className="history-item" key={gift.id}><div className={`history-mark ${gift.status === "Returned" ? "returned" : "given"}`}>{gift.status === "Returned" ? <RotateIcon/> : <Heart size={17}/>}</div><div className="history-item-copy"><strong>{gift.title}</strong><span>For {personNameById(people, gift.personId)} · {occasionNameById(occasions, gift.occasionId)}</span>{gift.reaction && <p>“{gift.reaction}”</p>}{gift.returnReason && <p>{gift.returnReason}</p>}</div><div className="history-item-meta"><Badge tone={gift.status === "Given" ? "sage" : "muted"}>{gift.status}</Badge><strong>{money(gift.actualPrice, currency)}</strong><span>{formatDate(gift.givenDate || gift.returnedDate)}</span></div></div>)}</div></section>}</div>;

  const RemindersPage = () => <div className="page-stack"><PageIntro eyebrow="A FRIENDLY NUDGE" title="Keep the moment in view." description="GiftNest checks reminders when you open the app. Browser notifications need your permission and work while the app is active." action={<button className="button button-outline" onClick={enableNotifications}><Bell size={15}/> {notificationsEnabled ? "Notifications enabled" : "Enable notifications"}</button>} />{reminders.length === 0 ? <EmptyState icon={CheckCircle2} title="Nothing due today" description="Your reminder list is clear. Upcoming occasions will appear here when a reminder is due."/> : <section className="surface-card"><div className="reminder-list">{reminders.map((reminder) => <div className="reminder-item" key={reminder.id}><div className="reminder-icon"><Bell size={17}/></div><div className="reminder-copy"><strong>{reminder.title}</strong><p>{reminder.body}</p><span>{reminder.personName} · {reminder.occasionTitle}</span></div><button className="button button-outline button-small" onClick={() => dismissReminder(reminder)}>Dismiss</button></div>)}</div></section>}<section className="surface-card"><SectionTitle eyebrow="UPCOMING DATES" title="Your reminder schedule" description="Lead time is set separately for each occasion."/>{upcoming.length === 0 ? <p className="muted-copy">Add an occasion to build a reminder schedule.</p> : <div className="schedule-list">{upcoming.slice(0, 10).map((item) => <div key={item.id} className="schedule-row"><div><strong>{item.personName} · {item.title}</strong><span>{formatDate(localDateKey(item.nextDate), { year: "numeric" })}</span></div><Badge tone="muted">{item.leadTimeDays || 14} days before</Badge></div>)}</div>}</section></div>;

  const SettingsPage = () => <div className="page-stack"><PageIntro eyebrow="YOUR WORKSPACE, YOUR WAY" title="Settings & safety." description="Choose how GiftNest looks, keep your data portable, and manage reminders." />
    <section className="surface-card settings-card"><SectionTitle eyebrow="APPEARANCE" title="Make it feel like yours"/><div className="setting-row"><div className="setting-icon"><Sun size={18}/></div><div className="setting-copy"><strong>Colour theme</strong><span>Choose the look you prefer on this device.</span></div><div className="segmented-control"><button className={!dark ? "active" : ""} onClick={() => setDark(false)}><Sun size={14}/> Light</button><button className={dark ? "active" : ""} onClick={() => setDark(true)}><Moon size={14}/> Dark</button></div></div><div className="setting-row"><div className="setting-icon"><CircleDollarSign size={18}/></div><div className="setting-copy"><strong>Display currency</strong><span>GiftNest uses this for displayed prices.</span></div><select className="setting-select" value={currency} onChange={async (event) => { setCurrency(event.target.value); await saveSetting("currency", event.target.value); showToast("Currency preference updated."); }}>{CURRENCIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></div></section>
    <section className="surface-card settings-card"><SectionTitle eyebrow="REMINDERS" title="Gentle nudges"/><div className="setting-row"><div className="setting-icon"><Bell size={18}/></div><div className="setting-copy"><strong>Browser notifications</strong><span>{notificationsEnabled ? "Permission is enabled for this browser." : "Optional. GiftNest will still show reminders in the app."}</span></div><button className={`button ${notificationsEnabled ? "button-outline" : "button-dark"} button-small`} onClick={enableNotifications}>{notificationsEnabled ? "Check permission" : "Enable"}</button></div><p className="settings-note"><Info size={14}/> A local-only web app cannot guarantee scheduled alerts while the browser is fully closed. GiftNest checks due reminders on app open and can notify while active.</p></section>
    <section className="surface-card settings-card"><SectionTitle eyebrow="YOUR DATA" title="Back up before you need it" description="Your information is stored locally in this browser. Export a backup before changing devices or clearing site data."/><div className="backup-actions"><button className="backup-action" onClick={handleExportJson}><span className="backup-action-icon"><Download size={18}/></span><span><strong>Export full backup</strong><small>JSON · people, occasions, gifts and history</small></span><ArrowUpRight size={16}/></button><button className="backup-action" onClick={exportCsv}><span className="backup-action-icon"><FileText size={18}/></span><span><strong>Export gifts to CSV</strong><small>Open in a spreadsheet</small></span><ArrowUpRight size={16}/></button><label className="backup-action upload-action"><span className="backup-action-icon"><Upload size={18}/></span><span><strong>Import and merge backup</strong><small>Bring records from another GiftNest export</small></span><input type="file" accept="application/json,.json" onChange={(event) => handleImport(event, "merge")}/><ArrowUpRight size={16}/></label><label className="backup-action upload-action"><span className="backup-action-icon"><Archive size={18}/></span><span><strong>Replace with backup</strong><small>Replaces all current local records</small></span><input type="file" accept="application/json,.json" onChange={(event) => handleImport(event, "replace")}/><ArrowUpRight size={16}/></label></div></section>
    {archivedPeople.length > 0 && <section className="surface-card settings-card"><SectionTitle eyebrow="YOUR ARCHIVE" title="Archived people" description="Their gift plans and history are kept safely. Restore a profile to bring it back into your workspace."/><div className="schedule-list">{archivedPeople.map((person) => <div className="schedule-row" key={person.id}><div><strong>{person.name}</strong><span>{person.relationship}</span></div><button className="button button-outline button-small" onClick={() => handleRestorePerson(person)}>Restore</button></div>)}</div></section>}
    <section className="surface-card settings-card danger-zone"><SectionTitle eyebrow="DESTRUCTIVE ACTIONS" title="Start fresh"/><div className="setting-row"><div className="setting-icon"><Trash2 size={18}/></div><div className="setting-copy"><strong>Clear all local data</strong><span>Removes people, occasions, gifts, reminders and settings from this browser.</span></div><button className="button button-danger button-small" onClick={handleClearData}>Clear data</button></div></section>
    <div className="privacy-footnote"><ShieldCheck size={16}/> <span><strong>Private by default.</strong> GiftNest stores your records on this device; there is no account, remote database or analytics. Optional link previews send only the public product URL to a metadata provider.</span></div>
  </div>;

  const SearchPage = () => <div className="page-stack"><PageIntro eyebrow="YOUR GIFT NOTEBOOK" title="Find that idea again." description="Search gifts, notes, tags, people and occasions."/><div className="search-toolbar"><div className="search-field search-field-large"><Search size={18}/><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try “coffee”, “Mum” or “shortlisted”..."/></div><select className="setting-select" value={searchStatusFilter} onChange={(event) => setSearchStatusFilter(event.target.value)}><option>All statuses</option>{["Idea", "Shortlisted", "Bought", "Given", "Returned"].map((status) => <option key={status}>{status}</option>)}</select><select className="setting-select" value={searchPersonFilter} onChange={(event) => setSearchPersonFilter(event.target.value)}><option>All people</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select><select className="setting-select" value={searchOccasionFilter} onChange={(event) => setSearchOccasionFilter(event.target.value)}><option>All occasions</option>{occasions.map((occasion) => <option key={occasion.id} value={occasion.id}>{occasion.title}</option>)}</select><select className="setting-select" value={searchPriceFilter} onChange={(event) => setSearchPriceFilter(event.target.value)}><option>Any price</option><option>Under ₹500</option><option>₹500–₹1,000</option><option>₹1,000–₹2,500</option><option>₹2,500+</option></select><select className="setting-select" value={searchSort} onChange={(event) => setSearchSort(event.target.value)}><option value="recent">Recently updated</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="priority">Priority</option></select></div>{searchResults.length === 0 ? <EmptyState icon={Search} title={search ? "No matching gifts" : "Search your saved ideas"} description={search ? "Try another phrase or clear your search." : "Your saved gift ideas will appear here as you add them."}/> : <section className="surface-card"><div className="result-count result-count-top">{searchResults.length} matching gift {searchResults.length === 1 ? "idea" : "ideas"}</div><GiftList gifts={searchResults} people={people} occasions={occasions} currency={currency} onEdit={(gift) => openGiftModal(gift)} onStatus={openStatusModal} onArchive={(gift) => archiveRecord("gift", gift)}/></section>}</div>;

  const renderPage = () => {
    switch (page) {
      case "dashboard": return DashboardPage();
      case "people": return PeoplePage();
      case "person-detail": return PersonDetailPage();
      case "occasions": return OccasionsPage();
      case "discover": return DiscoverPage();
      case "budget": return BudgetPage();
      case "history": return HistoryPage();
      case "reminders": return RemindersPage();
      case "settings": return SettingsPage();
      case "search": return SearchPage();
      default: return DashboardPage();
    }
  };

  if (loading) return <div className={`app-loading ${dark ? "theme-dark" : ""}`}><div className="loading-mark"><Gift size={25}/></div><strong>GiftNest</strong><span>Gathering your thoughtful plans...</span></div>;

  return (
    <div className={`app-shell ${dark ? "theme-dark" : "theme-light"}`}>
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => goTo("dashboard")}><span className="brand-symbol"><Gift size={21}/></span><span className="brand-word">gift<span>nest</span><small>EVERY GIFT HAS A STORY</small></span></button>
        <div className="sidebar-section-label">YOUR SPACE</div>
        <nav className="sidebar-nav">{NAV_ITEMS.map(({ id, label, icon: Icon }) => <button key={id} className={`sidebar-link ${page === id || (page === "person-detail" && id === "people") ? "active" : ""}`} onClick={() => goTo(id)}><Icon size={17}/><span>{label}</span>{id === "reminders" && reminders.length > 0 && <i className="nav-indicator">{reminders.length}</i>}{id === "people" && <small>{people.length}</small>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="sidebar-quote"><span className="quote-mark">“</span><p>The smallest gesture can mean the most.</p><span className="quote-credit">A NOTE TO SELF</span></div><div className="guest-profile"><div className="guest-avatar">G</div><div><strong>Guest workspace</strong><span>Saved on this device</span></div><span className="local-dot" title="Local storage"/></div></div>
      </aside>

      <main className="main-shell">
        <header className="topbar"><div className="topbar-left"><div className="mobile-brand"><span className="brand-symbol"><Gift size={19}/></span><strong>gift<span>nest</span></strong></div><div className="breadcrumb"><span>GiftNest</span><ChevronRight size={13}/><strong>{pageTitle}</strong></div></div><div className="topbar-actions"><label className="top-search"><Search size={15}/><input value={search} onChange={(event) => { setSearch(event.target.value); if (event.target.value.trim()) setPage("search"); }} onFocus={() => search && setPage("search")} placeholder="Search your gifts..."/><kbd>⌘ K</kbd></label><button className="header-icon-button" onClick={() => goTo("reminders")} aria-label="Reminders"><Bell size={17}/>{reminders.length > 0 && <i/>}</button><button className="header-icon-button" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button><button className="button button-dark header-add" onClick={() => openPersonModal()}><Plus size={15}/> Add person</button></div></header>
        <div className="page-container">{renderPage()}<footer className="app-footer"><span>© {new Date().getFullYear()} GiftNest</span><span>Thoughtfully planned, privately kept <Heart size={13}/></span><button onClick={() => goTo("settings")}>Privacy & settings</button></footer></div>
      </main>

      <nav className="mobile-nav">{[{ id: "dashboard", label: "Home", icon: LayoutDashboard }, { id: "people", label: "People", icon: Users }, { id: "discover", label: "Discover", icon: Sparkles }, { id: "budget", label: "Budget", icon: Wallet }, { id: "settings", label: "Settings", icon: Settings }].map(({ id, label, icon: Icon }) => <button key={id} className={page === id || (page === "person-detail" && id === "people") ? "active" : ""} onClick={() => goTo(id)}><Icon size={19}/><span>{label}</span></button>)}</nav>

      {toast && <div className="toast-message"><CheckCircle2 size={16}/>{toast}</div>}

      {modal?.type === "person" && <Modal title={modal.person ? "Edit person" : "Add someone special"} eyebrow="THE PEOPLE IN YOUR LIFE" description="A few details help GiftNest keep their moments and preferences together." onClose={() => setModal(null)}><form className="form-grid" onSubmit={savePerson}><FormField label="Name *"><input autoFocus required maxLength={80} value={personForm.name} onChange={setFormField(setPersonForm)} name="name" placeholder="e.g. Mum, Alex, Sam"/></FormField><FormField label="Relationship"><select name="relationship" value={personForm.relationship} onChange={setFormField(setPersonForm)}>{RELATIONSHIPS.map((item) => <option key={item}>{item}</option>)}</select></FormField><FormField label="Birthday"><input type="date" name="birthday" value={personForm.birthday} onChange={setFormField(setPersonForm)}/><small>We'll create or update a yearly birthday occasion.</small></FormField><FormField label="Default gift budget"><input type="number" min="0" step="1" name="budget" value={personForm.budget} onChange={setFormField(setPersonForm)} placeholder="Optional"/></FormField><FormField label="Interests" hint="Separate interests with commas."><input name="interests" value={personForm.interests} onChange={setFormField(setPersonForm)} placeholder="Books, coffee, gardening"/></FormField><FormField label="Likes"><input name="likes" value={personForm.likes} onChange={setFormField(setPersonForm)} placeholder="Things they enjoy"/></FormField><FormField label="Avoid / do not buy"><input name="dislikes" value={personForm.dislikes} onChange={setFormField(setPersonForm)} placeholder="Useful things to remember"/></FormField><FormField label="Sizes"><input name="sizes" value={personForm.sizes} onChange={setFormField(setPersonForm)} placeholder="Optional clothing / shoe sizes"/></FormField><FormField label="Notes" className="field-wide"><textarea name="notes" value={personForm.notes} onChange={setFormField(setPersonForm)} rows="3" placeholder="Anything you want to remember..."/></FormField><div className="modal-actions field-wide"><button className="button button-quiet" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-dark" type="submit">{modal.person ? "Save changes" : "Add person"} <ArrowRight size={15}/></button></div></form></Modal>}

      {modal?.type === "occasion" && <Modal title={modal.occasion ? "Edit occasion" : "Add an occasion"} eyebrow="A DATE WORTH REMEMBERING" description="Give the occasion a date, a planning budget and a reminder lead time." onClose={() => setModal(null)}><form className="form-grid" onSubmit={saveOccasion}><FormField label="Person *"><select required value={occasionForm.personId} name="personId" onChange={setFormField(setOccasionForm)}><option value="">Choose a person</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></FormField><FormField label="Occasion title *"><input required maxLength={80} name="title" value={occasionForm.title} onChange={setFormField(setOccasionForm)} placeholder="Birthday, Diwali, anniversary..."/></FormField><FormField label="Date *"><input required type="date" name="date" value={occasionForm.date} onChange={setFormField(setOccasionForm)}/></FormField><FormField label="Repeats"><select name="recurrence" value={occasionForm.recurrence} onChange={setFormField(setOccasionForm)}><option value="none">Does not repeat</option><option value="yearly">Every year</option><option value="monthly">Every month</option></select></FormField><FormField label="Budget"><input type="number" min="0" name="budget" value={occasionForm.budget} onChange={setFormField(setOccasionForm)} placeholder="Optional"/></FormField><FormField label="Remind me (days before)"><input type="number" min="1" max="365" name="leadTimeDays" value={occasionForm.leadTimeDays} onChange={setFormField(setOccasionForm)}/></FormField><FormField label="Notes" className="field-wide"><textarea rows="3" name="notes" value={occasionForm.notes} onChange={setFormField(setOccasionForm)} placeholder="Details about this occasion..."/></FormField><div className="modal-actions field-wide"><button className="button button-quiet" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-dark" type="submit">{modal.occasion ? "Save changes" : "Save occasion"} <ArrowRight size={15}/></button></div></form></Modal>}

      {modal?.type === "gift" && <Modal title={modal.gift ? "Edit gift idea" : "Save a gift idea"} eyebrow="A THOUGHT WORTH KEEPING" description="Add the details now. You can update the price and status as your plan takes shape." onClose={() => setModal(null)}><form className="form-grid" onSubmit={saveGift}><FormField label="For *"><select required name="personId" value={giftForm.personId} onChange={(event) => { setGiftForm((current) => ({ ...current, personId: event.target.value, occasionId: "" })); }}><option value="">Choose a person</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></FormField><FormField label="Occasion"><select name="occasionId" value={giftForm.occasionId} onChange={setFormField(setGiftForm)}><option value="">No occasion assigned</option>{occasions.filter((item) => item.personId === Number(giftForm.personId)).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></FormField><FormField label="Gift title *"><input required name="title" value={giftForm.title} onChange={setFormField(setGiftForm)} placeholder="What are you thinking of giving?"/></FormField><FormField label="Estimated price"><input type="number" min="0" name="estPrice" value={giftForm.estPrice} onChange={setFormField(setGiftForm)} placeholder="0"/></FormField><FormField label="Product link" className="field-wide"><div className="link-input-row"><input type="url" name="link" value={giftForm.link} onChange={setFormField(setGiftForm)} placeholder="https://..."/><button className="button button-outline button-small" type="button" disabled={previewLoading} onClick={previewGiftLink}>{previewLoading ? "Checking…" : "Fetch preview"}</button></div><small>Preview is optional. The public URL is sent to a third-party metadata service; you can always enter details manually.</small></FormField>{giftPreview && <div className="link-preview-card field-wide">{giftPreview.imageUrl && <img src={giftPreview.imageUrl} alt=""/>}<div><strong>{giftPreview.title || "Page details found"}</strong><span>{giftPreview.store}</span>{giftPreview.description && <p>{giftPreview.description}</p>}</div></div>}<FormField label="Store"><input name="store" value={giftForm.store} onChange={setFormField(setGiftForm)} placeholder="Where to buy"/></FormField><FormField label="Priority"><select name="priority" value={giftForm.priority} onChange={setFormField(setGiftForm)}><option value="1">1 · Low</option><option value="2">2 · Normal</option><option value="3">3 · Medium</option><option value="4">4 · High</option><option value="5">5 · Must buy</option></select></FormField>{!modal.gift ? <FormField label="Starting status"><select name="status" value={giftForm.status} onChange={setFormField(setGiftForm)}><option>Idea</option><option>Shortlisted</option></select></FormField> : <div className="form-field"><span>Current status</span><div className="field-static-value">{modal.gift.status} · Change it from the gift list.</div></div>}<FormField label="Tags" className="field-wide" hint="Separate tags with commas."><input name="tags" value={giftForm.tags} onChange={setFormField(setGiftForm)} placeholder="books, handmade, experience"/></FormField><FormField label="Notes" className="field-wide"><textarea rows="3" name="notes" value={giftForm.notes} onChange={setFormField(setGiftForm)} placeholder="Why this might be right for them..."/></FormField><div className="modal-actions field-wide"><button className="button button-quiet" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-dark" type="submit">{modal.gift ? "Save changes" : "Save idea"} <ArrowRight size={15}/></button></div></form></Modal>}

      {modal?.type === "status" && <Modal title={`${modal.nextStatus === "Given" ? "Mark this gift as given" : modal.nextStatus === "Bought" ? "Record the purchase" : modal.nextStatus === "Returned" ? "Record a return" : "Update gift status"}`} eyebrow={modal.gift.title.toUpperCase()} description="This change is recorded in the gift's status history." onClose={() => setModal(null)}><form className="form-grid" onSubmit={applyStatus}>{modal.nextStatus === "Bought" && <><FormField label="Actual price paid *"><input required type="number" min="0" name="actualPrice" value={statusForm.actualPrice} onChange={setFormField(setStatusForm)} /></FormField><FormField label="Purchase date"><input type="date" name="boughtDate" value={statusForm.boughtDate} onChange={setFormField(setStatusForm)}/></FormField><FormField label="Order number"><input name="orderNumber" value={statusForm.orderNumber} onChange={setFormField(setStatusForm)} placeholder="Optional"/></FormField></>}{modal.nextStatus === "Given" && <><FormField label="Date given"><input type="date" name="givenDate" value={statusForm.givenDate} onChange={setFormField(setStatusForm)}/></FormField><FormField label="Reaction / note" className="field-wide"><textarea rows="3" name="reaction" value={statusForm.reaction} onChange={setFormField(setStatusForm)} placeholder="How did they like it?"/></FormField></>}{modal.nextStatus === "Returned" && <><FormField label="Refund amount"><input required type="number" min="0" name="refundAmount" value={statusForm.refundAmount} onChange={setFormField(setStatusForm)}/></FormField><FormField label="Reason"><input name="returnReason" value={statusForm.returnReason} onChange={setFormField(setStatusForm)} placeholder="Optional"/></FormField></>}{modal.nextStatus === "Shortlisted" && <p className="modal-inline-note"><Bookmark size={16}/> This idea will be added to your shortlist.</p>}<div className="modal-actions field-wide"><button className="button button-quiet" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-dark" type="submit">Confirm {modal.nextStatus.toLowerCase()} <ArrowRight size={15}/></button></div></form></Modal>}

      {modal?.type === "suggestion-save" && <Modal title="Save this idea" eyebrow="FROM THE GIFT EDIT" description={`Add “${modal.item.title}” to someone's gift list. You can edit the details later.`} onClose={() => setModal(null)}><form className="form-grid" onSubmit={saveSuggestion}><div className="suggestion-preview field-wide"><img src={modal.item.imageUrl} alt={modal.item.title}/><div><strong>{modal.item.title}</strong><span>{money(modal.item.estPrice, currency)} · Approximate price</span><p>{modal.item.description}</p></div></div><FormField label="Save for *" className="field-wide"><select required value={catalogPersonId} onChange={(event) => { setCatalogPersonId(event.target.value); setCatalogOccasionId(""); }}><option value="">Choose a person</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></FormField><FormField label="Occasion"><select value={catalogOccasionId} onChange={(event) => setCatalogOccasionId(event.target.value)}><option value="">No occasion assigned</option>{occasions.filter((item) => item.personId === Number(catalogPersonId)).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></FormField><FormField label="Starting status"><select value={catalogSaveStatus} onChange={(event) => setCatalogSaveStatus(event.target.value)}><option>Idea</option><option>Shortlisted</option></select></FormField><div className="modal-actions field-wide"><button className="button button-quiet" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-dark" type="submit"><Bookmark size={14}/> Save to list</button></div></form></Modal>}
    </div>
  );
}

function PageIntro({ eyebrow, title, description, action }) {
  return <div className="page-intro"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <div className="page-intro-action">{action}</div>}</div>;
}

function GiftRow({ gift, people, occasions, currency, onOpen }) {
  return <button className="recent-gift-row" onClick={onOpen}><div className="recent-gift-thumb">{gift.imageUrl ? <img src={gift.imageUrl} alt=""/> : <Gift size={18}/>}</div><div className="recent-gift-copy"><strong>{gift.title}</strong><span>{personNameById(people, gift.personId)} · {occasionNameById(occasions, gift.occasionId)}</span></div><div className="recent-gift-end"><Badge tone={gift.status === "Bought" || gift.status === "Given" ? "sage" : "muted"}>{gift.status}</Badge><strong>{money(gift.actualPrice ?? gift.estPrice, currency)}</strong></div></button>;
}

function OccasionRow({ occasion, person, budget, currency, onEdit, onArchive, onOpen }) {
  const date = nextDateFor(occasion);
  const days = daysUntil(date);
  return <div className="occasion-row"><div className="occasion-date-block"><strong>{date.getDate()}</strong><span>{date.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()}</span></div><div className="occasion-row-copy"><strong>{occasion.title}</strong><span>{person?.name || "Person"} · {occasion.recurrence === "yearly" ? "Repeats yearly" : occasion.recurrence === "monthly" ? "Repeats monthly" : formatDate(occasion.date)}</span><small>{days === 0 ? "Today" : days < 0 ? `${Math.abs(days)} days ago` : `${days} days away`} · {occasion.leadTimeDays || 14}-day reminder</small></div><div className="occasion-row-budget">{budget?.hasBudget ? <><strong>{money(budget.spent + budget.committed, currency)}</strong><span>of {money(budget.budget, currency)}</span></> : <span>No budget</span>}</div><div className="row-actions">{onOpen && <button className="icon-quiet" onClick={onOpen} aria-label="Open person"><ArrowUpRight size={15}/></button>}<button className="icon-quiet" onClick={onEdit} aria-label="Edit occasion"><Pencil size={15}/></button><button className="icon-quiet" onClick={onArchive} aria-label="Archive occasion"><Archive size={15}/></button></div></div>;
}

function GiftList({ gifts, people, occasions, currency, onEdit, onStatus, onArchive, onDiscover }) {
  if (!gifts.length) return <EmptyState icon={Gift} title="No gift ideas yet" description="Start with a manual idea or find inspiration in the gift catalogue." action={<div className="inline-actions"><button className="button button-outline" onClick={onDiscover}><Sparkles size={14}/> Discover ideas</button></div>}/>;
  return <div className="gift-table">{gifts.map((gift) => <div className="gift-table-row" key={gift.id}><div className="gift-table-image">{gift.imageUrl ? <img src={gift.imageUrl} alt=""/> : <Gift size={18}/>}</div><div className="gift-table-main"><strong>{gift.title}</strong><span>{personNameById(people, gift.personId)} · {occasionNameById(occasions, gift.occasionId)}</span>{gift.tags?.length > 0 && <small>{gift.tags.join(" · ")}</small>}{gift.link && <a className="gift-table-link" href={gift.link} target="_blank" rel="noopener noreferrer">Open product link <ExternalLink size={11}/></a>}</div><div className="gift-table-price"><strong>{money(gift.actualPrice ?? gift.estPrice, currency)}</strong><span>{gift.actualPrice !== null && gift.actualPrice !== undefined ? "Actual / estimate" : "Estimated"}</span></div><Badge tone={gift.status === "Given" || gift.status === "Bought" ? "sage" : gift.status === "Returned" ? "danger" : "muted"}>{gift.status}</Badge><div className="row-actions"><button className="icon-quiet" onClick={() => onEdit(gift)} aria-label="Edit gift"><Pencil size={15}/></button>{gift.status === "Idea" && <button className="icon-quiet" onClick={() => onStatus(gift, "Shortlisted")} aria-label="Shortlist"><Bookmark size={15}/></button>}{gift.status === "Shortlisted" && <button className="icon-quiet" onClick={() => onStatus(gift, "Bought")} aria-label="Mark bought"><ShoppingBag size={15}/></button>}{gift.status === "Bought" && <><button className="icon-quiet" onClick={() => onStatus(gift, "Given")} aria-label="Mark given"><Check size={15}/></button><button className="icon-quiet" onClick={() => onStatus(gift, "Returned")} aria-label="Mark returned"><Archive size={15}/></button></>}<button className="icon-quiet danger-quiet" onClick={() => onArchive(gift)} aria-label="Archive gift"><Archive size={15}/></button></div></div>)}</div>;
}

function Preference({ label, value }) {
  return <div className="preference-item"><span>{label}</span><p>{value || "Not added yet"}</p></div>;
}

function RotateIcon() {
  return <Archive size={17}/>;
}

export default App;
