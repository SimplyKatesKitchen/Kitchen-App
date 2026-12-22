import React from 'react';
import { useAppData } from '../../context/AppDataContext';
import { AUTHORIZED_ADMIN_EMAILS } from '../../lib/constants';

export const AdminCustomersTab: React.FC = () => {
  const { customers } = useAppData();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Customer Directory
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Registered customer accounts and notification preferences. Access is
          strictly restricted to authorized administrators.
        </p>
      </div>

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
      ) : (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden divide-y divide-[#E8DFE0]">
          {customers.map((customer) => {
            const isOwnerAdmin = (
              AUTHORIZED_ADMIN_EMAILS as readonly string[]
            ).includes((customer.email || '').toLowerCase());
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
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-[#1F1D1E]">
                      {customer.displayName || 'Unnamed Customer'}
                    </p>
                    {isOwnerAdmin && (
                      <span className="text-xs font-semibold text-[#C91852]">
                        · Admin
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
                </div>

                <div className="text-xs text-[#625A5C] sm:text-right shrink-0">
                  <p className="font-medium text-[#1F1D1E]">Opt-ins</p>
                  <p>{prefs.length > 0 ? prefs.join(', ') : 'None selected'}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
