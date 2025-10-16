/**
 * Guest CRUD Hook
 *
 * Provides CRUD state management and operations for guests using the useCRUD hook.
 */

import { FormFieldConfig } from "../../../hooks";
import type {
  GuestWithPersonalData,
  GuestCreationData,
  GuestUpdateData,
} from "../../../hooks/queries/hotel-management/guests";
import {
  useCreateGuest,
  useUpdateGuest,
  useDeleteGuest,
} from "../../../hooks/queries/hotel-management/guests";
import { useCRUDWithMutations, getHotelId } from "./useCRUDWithMutations";
import { generateAccessCode } from "../../../utils";

/**
 * Enhanced Guest type with UI-specific fields
 */
export type EnhancedGuest = GuestWithPersonalData & {
  fullName?: string;
  displayEmail?: string;
};

interface UseGuestCRUDProps {
  initialGuests: GuestWithPersonalData[];
  formFields: FormFieldConfig[];
}

/**
 * Hook for managing guest CRUD operations
 *
 * @param props - Initial guests and form fields configuration
 * @returns CRUD state and handlers for guests
 *
 * @example
 * ```tsx
 * const guestCRUD = useGuestCRUD({
 *   initialGuests: guests,
 *   formFields: GuestFormFields,
 * });
 * ```
 */
export const useGuestCRUD = ({
  initialGuests,
  formFields,
}: UseGuestCRUDProps) => {
  // Use the CRUD with mutations helper for database integration
  const crud = useCRUDWithMutations<
    GuestWithPersonalData & { id: string },
    GuestCreationData,
    GuestUpdateData
  >({
    initialData: initialGuests as (GuestWithPersonalData & { id: string })[],
    formFields,
    searchFields: ["guest_name", "room_number", "guest_email"],
    defaultViewMode: "list",
    createMutation: useCreateGuest(),
    updateMutation: useUpdateGuest(),
    deleteMutation: useDeleteGuest(),
    // Transform form data to database insert format
    transformCreate: (data) => {
      // Build guest_name from first_name and last_name
      const firstName = (data.first_name as string) || "";
      const lastName = (data.last_name as string) || "";
      const fullName = `${firstName} ${lastName}`.trim();

      // Generate access code if not provided
      const accessCode = (data.access_code as string) || generateAccessCode();

      // Generate default verification code and expiration
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + 30); // 30 days from now

      return {
        guestData: {
          room_number: (data.room_number as string) || "",
          guest_name: fullName || "",
          hashed_verification_code: accessCode, // Use the access code
          access_code_expires_at: expirationDate.toISOString(),
          is_active: (data.is_active as boolean) ?? true,
          dnd_status: (data.dnd_status as boolean) ?? false,
          hotel_id: getHotelId(),
        },
        personalData: {
          first_name: firstName,
          last_name: lastName,
          guest_email: (data.guest_email as string) || "",
          phone_number: (data.phone_number as string) || undefined,
          date_of_birth: (data.date_of_birth as string) || undefined,
          country: (data.country as string) || undefined,
          language: (data.language as string) || undefined,
        },
      };
    },
    // Transform form data to database update format
    transformUpdate: (id, data) => {
      // Build guest_name from first_name and last_name
      const firstName = (data.first_name as string) || "";
      const lastName = (data.last_name as string) || "";
      const fullName = `${firstName} ${lastName}`.trim();

      return {
        id: id as string,
        hotelId: getHotelId(),
        guestData: {
          room_number: data.room_number as string,
          guest_name: fullName,
          is_active: data.is_active as boolean,
          dnd_status: data.dnd_status as boolean,
        },
        personalData: {
          first_name: firstName,
          last_name: lastName,
          guest_email: (data.guest_email as string) || undefined,
          phone_number: (data.phone_number as string) || undefined,
          date_of_birth: (data.date_of_birth as string) || undefined,
          country: (data.country as string) || undefined,
          language: (data.language as string) || undefined,
        },
      };
    },
    // Transform ID for delete operation
    transformDelete: (id) => ({
      id: id as string,
      hotelId: getHotelId(),
    }),
    // Optional: Customize how new entities appear in local state
    formatNewEntity: (formData) => ({
      ...formData,
      created_at: new Date().toISOString(),
      is_active: (formData.is_active as boolean) ?? true,
      dnd_status: (formData.dnd_status as boolean) ?? false,
    }),
    formatUpdatedEntity: (formData) => formData,
  });

  // Map crud result to the expected return structure
  return {
    data: crud.data as GuestWithPersonalData[],
    searchAndFilter: crud.searchAndFilter,
    modalState: crud.modalState,
    modalActions: crud.modalActions,
    formState: crud.formState,
    formActions: crud.formActions,
    handleStatusToggle: crud.handleStatusToggle,
    handleCreateSubmit: crud.handleCreateSubmit,
    handleEditSubmit: crud.handleEditSubmit,
    handleDeleteConfirm: crud.handleDeleteConfirm,
  };
};
