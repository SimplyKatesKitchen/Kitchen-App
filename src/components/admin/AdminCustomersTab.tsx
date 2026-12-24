import React, { useMemo, useState } from 'react';
import { Briefcase, Home, Search } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  AUTHORIZED_ADMIN_EMAILS,
  getAdminRoleTitle,
} from '../../lib/constants';
import {
  estimateDistanceFromKitchenMiles,
  formatAddressSingleLine,
  isCompleteSavedAddress,
} from '../../lib/delivery';
import { UserAvatar } from '../UserAvatar';

const PAGE_SIZE = 25;

export const AdminCustomersTab: React.FC = () => {
  const { customers, adminHealth } = useAppData();
  const [queryText, setQueryText] = useState('');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((customer) =>
      [
        customer.displayName,
        customer.username,
        customer.email,
        customer.phone,
        customer.dietaryNotes,
        formatAddressSingleLine(customer.homeAddress),
        formatAddressSingleLine(customer.workAddress),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [customers, queryText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = filtered.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Customer Directory
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Registered customer accounts, @usernames, role titles, and
            notification preferences ({customers.length} loaded). Access is
            strictly restricted to authorized administrators.
          </p>
        </div>

        {customers.length > 0 && (
          <div className="relative w-full sm:w-72">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#8F8588] absolute left-3.5 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              aria-label="Search customers by name, username, email, or phone"
              value={queryText}
              onChange={(e) => {
                setQueryText(e.target.value);
                setPage(0);
              }}
              placeholder="Search name, @username, email…"
              className="w-full min-h-[42px] pl-10 pr-3.5 rounded-full border border-[#E8DFE0] bg-white text-sm text-[#1F1D1E]"
            />
          </div>
        )}
      </div>

      {adminHealth.customers?.truncated && (
        <p
          role="status"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#982043]"
        >
          Showing the latest loaded customer profiles to keep Firestore read
          usage within free-tier limits.
        </p>
      )}

      {customers.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 text-center">
          <p className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
            No registered customers yet
          </p>
          <p className="text-sm text-[#625A5C]">
            Customer profiles appear here automatically once users sign in and
            create an account.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-8 text-center">
          <p className="text-sm text-[#625A5C]">
            No accounts match &ldquo;{queryText}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden divide-y divide-[#E8DFE0]">
            {visible.map((customer) => {
              const isOwnerAdmin = (
                AUTHORIZED_ADMIN_EMAILS as readonly string[]
              ).includes((customer.email || '').toLowerCase());
              const roleTitle = isOwnerAdmin
                ? getAdminRoleTitle(customer.email, true)
                : null;
              const prefs = [
                customer.notifications?.weeklyMenu && 'Weekly Menu',
                customer.notifications?.popupEvents && 'Events',
                customer.notifications?.mealPrepUpdates && 'Meal Prep',
                customer.notifications?.promotions && 'Promotions',
              ].filter(Boolean);

              return (
                <div
                  key={customer.uid}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <UserAvatar
                      photoUrl={customer.photoUrl}
                      displayName={customer.displayName}
                      email={customer.email}
                      size="sm"
                      className="mt-0.5"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-[#1F1D1E]">
                          {customer.displayName || 'Unnamed Customer'}
                        </p>
                      {customer.username && (
                        <span className="text-xs font-medium text-[#625A5C]">
                          @{customer.username}
                        </span>
                      )}
                      {roleTitle && (
                        <span className="text-xs font-semibold text-[#C91852]">
                          · {roleTitle}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#625A5C] truncate">
                      {customer.email}
                      {customer.phone ? ` · ${customer.phone}` : ''}
                      {customer.preferredContact
                        ? ` · Prefers ${customer.preferredContact}`
                        : ''}
                    </p>
                      {customer.dietaryNotes && (
                        <p className="text-xs text-[#8F8588] mt-1">
                          Notes: {customer.dietaryNotes}
                        </p>
                      )}
                      {(isCompleteSavedAddress(customer.homeAddress) ||
                        isCompleteSavedAddress(customer.workAddress)) && (
                        <div className="mt-2 space-y-1 text-xs">
                          {isCompleteSavedAddress(customer.homeAddress) && (() => {
                            const r = estimateDistanceFromKitchenMiles(
                              customer.homeAddress.zip
                            );
                            return (
                              <p className="text-[#4E4649] flex flex-wrap items-center gap-1.5">
                                <Home className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
                                <strong className="text-[#1F1D1E]">Home:</strong>
                                <span>
                                  {formatAddressSingleLine(customer.homeAddress)}
                                </span>
                                {r.valid && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                      r.beyondMaxRadius
                                        ? 'bg-[#C91852] text-white'
                                        : r.withinRadius
                                        ? 'bg-[#EEF2E6] text-[#3C4D20]'
                                        : 'bg-[#FDF3F5] text-[#A51141]'
                                    }`}
                                  >
                                    {r.miles !== null ? `~${r.miles} mi · ` : ''}
                                    {r.beyondMaxRadius
                                      ? '>25 mi (Over Max)'
                                      : r.withinRadius
                                      ? '≤15 mi'
                                      : '15–25 mi (+$10)'}
                                  </span>
                                )}
                              </p>
                            );
                          })()}
                          {isCompleteSavedAddress(customer.workAddress) && (() => {
                            const r = estimateDistanceFromKitchenMiles(
                              customer.workAddress.zip
                            );
                            return (
                              <p className="text-[#4E4649] flex flex-wrap items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5 text-[#4E632B] shrink-0" />
                                <strong className="text-[#1F1D1E]">Work:</strong>
                                <span>
                                  {formatAddressSingleLine(customer.workAddress)}
                                </span>
                                {r.valid && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                      r.beyondMaxRadius
                                        ? 'bg-[#C91852] text-white'
                                        : r.withinRadius
                                        ? 'bg-[#EEF2E6] text-[#3C4D20]'
                                        : 'bg-[#FDF3F5] text-[#A51141]'
                                    }`}
                                  >
                                    {r.miles !== null ? `~${r.miles} mi · ` : ''}
                                    {r.beyondMaxRadius
                                      ? '>25 mi (Over Max)'
                                      : r.withinRadius
                                      ? '≤15 mi'
                                      : '15–25 mi (+$10)'}
                                  </span>
                                )}
                              </p>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-[#625A5C] sm:text-right shrink-0">
                    <p className="font-medium text-[#1F1D1E]">Opt-ins</p>
                    <p>
                      {prefs.length > 0 ? prefs.join(', ') : 'None selected'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Customer directory pages"
              className="flex items-center justify-between gap-3 text-xs text-[#625A5C]"
            >
              <span>
                Showing {safePage * PAGE_SIZE + 1}–
                {Math.min((safePage + 1) * PAGE_SIZE, filtered.length)} of{' '}
                {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="min-h-[38px] px-4 rounded-full border border-[#E8DFE0] bg-white font-semibold text-[#1F1D1E] disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="tabular-nums">
                  Page {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage + 1 >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="min-h-[38px] px-4 rounded-full border border-[#E8DFE0] bg-white font-semibold text-[#1F1D1E] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
};
