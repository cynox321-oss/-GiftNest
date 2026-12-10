import { useEffect, useState } from "react";
import {
  Gift,
  Plus,
  X,
  ShoppingBag,
  CheckCircle,
  Archive,
  ArrowRight,
} from "lucide-react";

import {
  getGifts,
  addGift,
  changeGiftStatus,
  archiveGift,
} from "../services/giftService";

const initialForm = {
  title: "",
  occasionId: "",
  estPrice: "",
  link: "",
  store: "",
  priority: "3",
  tags: "",
  notes: "",
};

const today = () => new Date().toISOString().slice(0, 10);

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export default function GiftManager({
  personId,
  personName,
  occasions = [],
  onNotice,
}) {
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);

  const [statusGift, setStatusGift] = useState(null);
  const [statusAction, setStatusAction] = useState("");

  const [details, setDetails] = useState({
    actualPrice: "",
    boughtDate: today(),
    givenDate: today(),
    orderNumber: "",
    reaction: "",
    returnReason: "",
    refundAmount: "",
  });

  async function loadGifts() {
    if (!personId) {
      setGifts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const records = await getGifts(personId);
      setGifts(records);
    } catch (error) {
      console.error("Could not load gifts:", error);
      onNotice?.("Couldn't load gift ideas.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGifts();
  }, [personId]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateDetails(event) {
    const { name, value } = event.target;

    setDetails((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleAddGift(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      onNotice?.("Give this idea a title.");
      return;
    }

    const estPrice = Number(form.estPrice || 0);

    if (!Number.isFinite(estPrice) || estPrice < 0) {
      onNotice?.("Enter a valid estimated price.");
      return;
    }

    const duplicate = gifts.find(
      (gift) =>
        gift.title.trim().toLowerCase() ===
        form.title.trim().toLowerCase()
    );

    if (
      duplicate &&
      !window.confirm(
        `Possible duplicate: "${duplicate.title}" already exists for ${personName}. Add anyway?`
      )
    ) {
      return;
    }

    const occasionId = form.occasionId
      ? Number(form.occasionId)
      : null;

    const occasion = occasions.find(
      (item) => item.id === occasionId
    );

    if (occasion?.budget > 0) {
      const planned = gifts
        .filter(
          (gift) =>
            gift.occasionId === occasionId &&
            ["Idea", "Shortlisted"].includes(gift.status)
        )
        .reduce(
          (total, gift) => total + Number(gift.estPrice || 0),
          0
        );

      if (planned + estPrice > occasion.budget) {
        const excess = planned + estPrice - occasion.budget;

        const confirmed = window.confirm(
          `This may put ${personName} ₹${excess.toLocaleString("en-IN")} over the budget. Add anyway?`
        );

        if (!confirmed) return;
      }
    }

    try {
      await addGift({
        personId,
        occasionId,
        title: form.title,
        estPrice,
        link: form.link.trim(),
        store: form.store.trim(),
        priority: Number(form.priority),
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        notes: form.notes.trim(),
        source: "manual",
        status: "Idea",
      });

      await loadGifts();

      setForm(initialForm);
      setShowForm(false);

      onNotice?.(`Idea added for ${personName}.`);
    } catch (error) {
      console.error("Could not create gift:", error);
      onNotice?.(error.message || "Couldn't save gift.");
    }
  }

  function openStatusForm(gift, action) {
    setStatusGift(gift);
    setStatusAction(action);

    setDetails({
      actualPrice: gift.actualPrice ?? gift.estPrice ?? "",
      boughtDate: today(),
      givenDate: today(),
      orderNumber: "",
      reaction: "",
      returnReason: "",
      refundAmount: gift.actualPrice ?? gift.estPrice ?? "",
    });
  }

  async function submitStatus(event) {
    event.preventDefault();

    try {
      if (statusAction === "Shortlisted") {
        await changeGiftStatus(statusGift.id, "Shortlisted");
      }

      if (statusAction === "Bought") {
        await changeGiftStatus(statusGift.id, "Bought", {
          actualPrice: Number(details.actualPrice),
          boughtDate: details.boughtDate,
          orderNumber: details.orderNumber,
        });
      }

      if (statusAction === "Given") {
        await changeGiftStatus(statusGift.id, "Given", {
          givenDate: details.givenDate,
          reaction: details.reaction,
        });
      }

      if (statusAction === "Returned") {
        await changeGiftStatus(statusGift.id, "Returned", {
          refundAmount: Number(details.refundAmount),
          returnReason: details.returnReason,
        });
      }

      await loadGifts();

      setStatusGift(null);
      setStatusAction("");

      onNotice?.(
        statusAction === "Given"
          ? "Gift complete!"
          : statusAction === "Returned"
            ? "Gift marked as returned."
            : `Gift marked as ${statusAction.toLowerCase()}.`
      );
    } catch (error) {
      console.error("Status update failed:", error);
      onNotice?.(error.message || "Couldn't update gift.");
    }
  }

  async function handleArchive(gift) {
    if (!window.confirm(`Archive "${gift.title}"?`)) return;

    try {
      await archiveGift(gift.id);
      await loadGifts();
      onNotice?.("Gift idea archived.");
    } catch (error) {
      console.error(error);
      onNotice?.("Couldn't archive this gift.");
    }
  }

  const statusColor = {
    Idea: "idea",
    Shortlisted: "shortlisted",
    Bought: "bought",
    Given: "given",
    Returned: "returned",
  };

  if (!personId) {
    return (
      <section className="section-block">
        <div className="empty-people">
          Select a person before managing gift ideas.
        </div>
      </section>
    );
  }

  return (
    <section className="section-block gift-manager">

      <div className="section-heading">
        <div>
          <div className="eyebrow">THOUGHTFUL POSSIBILITIES</div>
          <h2>Gift ideas</h2>
          <p>Plan something special for {personName}.</p>
        </div>

        <button
          className="text-button"
          onClick={() => setShowForm(true)}
        >
          Add gift <Plus size={15} />
        </button>
      </div>

      {loading ? (
        <div className="empty-people">Loading gift ideas...</div>
      ) : gifts.length === 0 ? (
        <div className="empty-people">
          <div className="empty-icon">
            <Gift size={23} />
          </div>

          <div>
            <strong>No gift ideas yet.</strong>
            <p>Start collecting ideas for {personName}.</p>
          </div>

          <button
            className="secondary-button"
            onClick={() => setShowForm(true)}
          >
            Add first idea <Plus size={15} />
          </button>
        </div>
      ) : (
        <div className="gift-list">
          {gifts.map((gift) => {
            const occasion = occasions.find(
              (item) => item.id === gift.occasionId
            );

            return (
              <article className="gift-item" key={gift.id}>
                <div className="gift-item-icon">
                  <Gift size={21} />
                </div>

                <div className="gift-item-info">
                  <strong>{gift.title}</strong>

                  <span>
                    {occasion?.title || "No occasion assigned"}
                    {" · "}
                    {money(gift.estPrice)}
                  </span>

                  {gift.status === "Bought" ||
                  gift.status === "Given" ? (
                    <span>
                      Actual: {money(gift.actualPrice)}
                    </span>
                  ) : null}

                  {gift.tags?.length > 0 && (
                    <span>{gift.tags.join(" · ")}</span>
                  )}

                  <span className={`gift-status ${statusColor[gift.status]}`}>
                    {gift.status}
                  </span>

                  {gift.link && (
                    <a
                      href={gift.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gift-external-link"
                    >
                      View product <ArrowRight size={13} />
                    </a>
                  )}
                </div>

                <div className="gift-item-actions">
                  {gift.status === "Idea" && (
                    <button
                      className="gift-action-button"
                      onClick={() => openStatusForm(gift, "Shortlisted")}
                    >
                      Shortlist
                    </button>
                  )}

                  {gift.status === "Shortlisted" && (
                    <button
                      className="gift-action-button"
                      onClick={() => openStatusForm(gift, "Bought")}
                    >
                      <ShoppingBag size={14} /> Bought
                    </button>
                  )}

                  {gift.status === "Bought" && (
                    <>
                      <button
                        className="gift-action-button"
                        onClick={() => openStatusForm(gift, "Given")}
                      >
                        <CheckCircle size={14} /> Given
                      </button>

                      <button
                        className="gift-secondary-action"
                        onClick={() => openStatusForm(gift, "Returned")}
                      >
                        Return
                      </button>
                    </>
                  )}

                  {gift.status !== "Given" &&
                    gift.status !== "Returned" && (
                      <button
                        className="gift-secondary-action"
                        onClick={() => handleArchive(gift)}
                        aria-label="Archive gift"
                        title="Archive gift"
                      >
                        <Archive size={14} />
                      </button>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ADD GIFT FORM */}

      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <form className="person-modal" onSubmit={handleAddGift}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setShowForm(false)}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <div className="modal-icon">
              <Gift size={22} />
            </div>

            <div className="eyebrow">A NEW POSSIBILITY</div>

            <h2>Add a gift idea</h2>

            <p>
              Save something thoughtful for {personName}.
            </p>

            <label htmlFor="gift-title">Gift title *</label>
            <input
              id="gift-title"
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="e.g. Wireless headphones"
              required
            />

            <label htmlFor="gift-occasion">Occasion</label>
            <select
              id="gift-occasion"
              name="occasionId"
              value={form.occasionId}
              onChange={updateField}
            >
              <option value="">No occasion assigned</option>
              {occasions.map((occasion) => (
                <option key={occasion.id} value={occasion.id}>
                  {occasion.title} — {occasion.date}
                </option>
              ))}
            </select>

            <label htmlFor="gift-price">Estimated price (₹)</label>
            <input
              id="gift-price"
              type="number"
              name="estPrice"
              min="0"
              step="1"
              value={form.estPrice}
              onChange={updateField}
              placeholder="e.g. 1500"
            />

            <label htmlFor="gift-link">Product link</label>
            <input
              id="gift-link"
              type="url"
              name="link"
              value={form.link}
              onChange={updateField}
              placeholder="https://example.com/product"
            />

            <label htmlFor="gift-store">Store</label>
            <input
              id="gift-store"
              name="store"
              value={form.store}
              onChange={updateField}
              placeholder="e.g. Amazon, local shop"
            />

            <label htmlFor="gift-priority">Priority</label>
            <select
              id="gift-priority"
              name="priority"
              value={form.priority}
              onChange={updateField}
            >
              <option value="1">1 — Low</option>
              <option value="2">2 — Normal</option>
              <option value="3">3 — Medium</option>
              <option value="4">4 — High</option>
              <option value="5">5 — Must buy</option>
            </select>

            <label htmlFor="gift-tags">Tags</label>
            <input
              id="gift-tags"
              name="tags"
              value={form.tags}
              onChange={updateField}
              placeholder="tech, books, handmade"
            />

            <label htmlFor="gift-notes">Notes</label>
            <input
              id="gift-notes"
              name="notes"
              value={form.notes}
              onChange={updateField}
              placeholder="Gift details..."
            />

            <button
              className="primary-button modal-submit"
              type="submit"
            >
              Save gift idea <ArrowRight size={16} />
            </button>
          </form>
        </div>
      )}

      {/* STATUS UPDATE FORM */}

      {statusGift && (
        <div className="modal-backdrop">
          <form className="person-modal" onSubmit={submitStatus}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setStatusGift(null)}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <div className="modal-icon">
              <ShoppingBag size={22} />
            </div>

            <div className="eyebrow">UPDATE GIFT STATUS</div>

            <h2>{statusGift.title}</h2>

            {statusAction === "Shortlisted" && (
              <p>Move this gift to your shortlist?</p>
            )}

            {statusAction === "Bought" && (
              <>
                <p>Record the purchase details.</p>

                <label htmlFor="actual-price">Actual price paid (₹) *</label>
                <input
                  id="actual-price"
                  type="number"
                  name="actualPrice"
                  min="0"
                  step="1"
                  value={details.actualPrice}
                  onChange={updateDetails}
                  required
                />

                <label htmlFor="bought-date">Purchase date</label>
                <input
                  id="bought-date"
                  type="date"
                  name="boughtDate"
                  value={details.boughtDate}
                  onChange={updateDetails}
                />

                <label htmlFor="order-number">Order number</label>
                <input
                  id="order-number"
                  name="orderNumber"
                  value={details.orderNumber}
                  onChange={updateDetails}
                  placeholder="Optional"
                />
              </>
            )}

            {statusAction === "Given" && (
              <>
                <p>Record the special moment.</p>

                <label htmlFor="given-date">Date given</label>
                <input
                  id="given-date"
                  type="date"
                  name="givenDate"
                  value={details.givenDate}
                  onChange={updateDetails}
                />

                <label htmlFor="reaction">Reaction or notes</label>
                <input
                  id="reaction"
                  name="reaction"
                  value={details.reaction}
                  onChange={updateDetails}
                  placeholder="Optional"
                />
              </>
            )}

            {statusAction === "Returned" && (
              <>
                <p>Record the return and refund.</p>

                <label htmlFor="refund">Refund amount (₹)</label>
                <input
                  id="refund"
                  type="number"
                  min="0"
                  name="refundAmount"
                  value={details.refundAmount}
                  onChange={updateDetails}
                />

                <label htmlFor="return-reason">Reason</label>
                <input
                  id="return-reason"
                  name="returnReason"
                  value={details.returnReason}
                  onChange={updateDetails}
                  placeholder="Optional"
                />
              </>
            )}

            <button
              className="primary-button modal-submit"
              type="submit"
            >
              Confirm {statusAction.toLowerCase()}
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      )}
    </section>
  );
}