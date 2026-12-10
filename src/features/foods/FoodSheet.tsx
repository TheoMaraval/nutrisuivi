import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { userMessage } from '../../data/errors';
import { useDeleteFood, useSaveFood, useSetFoodArchived } from '../../data/queries';
import { CATEGORY_LABELS, FOOD_CATEGORIES, type Food, type FoodCategory } from '../../domain/foods';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import {
  BASE_NUTRIENTS,
  EXTRA_NUTRIENTS,
  NUTRIENT_LABELS,
  type NutrientKey,
} from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { FormAlert } from '../../ui/FormAlert';
import { SelectField } from '../../ui/SelectField';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { useToast } from '../../ui/Toast';
import {
  emptyFoodInput,
  foodSchema,
  foodToInput,
  type FoodFormInput,
  type FoodFormOutput,
} from './foodSchema';

const FIND_ARCHIVED = 'Coche « Afficher les aliments archivés » pour le retrouver.';

const CATEGORY_OPTIONS = FOOD_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

function unitLabel(key: NutrientKey): string {
  return key === 'kcal' ? `${NUTRIENT_LABELS[key]} (kcal)` : `${NUTRIENT_LABELS[key]} (g)`;
}

interface FoodSheetProps {
  open: boolean;
  /** `null` : création. */
  food: Food | null;
  defaultCategory?: FoodCategory;
  onClose: () => void;
}

/** Création et modification d'un aliment (valeurs pour 100 g). Remonté à chaque ouverture (`key`). */
export function FoodSheet({ open, food, defaultCategory, onClose }: FoodSheetProps) {
  const formId = useId();
  const toast = useToast();
  const saveFood = useSaveFood();
  const setArchived = useSetFoodArchived();
  const deleteFood = useDeleteFood();
  const [formError, setFormError] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FoodFormInput, unknown, FoodFormOutput>({
    resolver: zodResolver(foodSchema),
    defaultValues: food ? foodToInput(food) : emptyFoodInput(defaultCategory),
  });

  const onSubmit = handleSubmit(async (input) => {
    setFormError(null);
    try {
      await saveFood.mutateAsync({ id: food?.id, input });
      toast({ message: 'Aliment enregistré.' });
      onClose();
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  async function toggleArchived() {
    if (!food) return;
    setArchiving(true);
    setFormError(null);
    try {
      await setArchived.mutateAsync({ id: food.id, archived: !food.archived });
      toast({
        message: food.archived
          ? `« ${food.name} » désarchivé.`
          : `« ${food.name} » archivé. ${FIND_ARCHIVED}`,
      });
      onClose();
    } catch (error) {
      setFormError(userMessage(error));
      setArchiving(false);
    }
  }

  async function confirmDelete() {
    if (!food) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const result = await deleteFood.mutateAsync(food.id);
      toast({
        message:
          result === 'deleted'
            ? `« ${food.name} » supprimé.`
            : food.archived
              ? `« ${food.name} » reste archivé : il est encore utilisé dans tes repas ou tes favoris.`
              : `« ${food.name} » est utilisé dans tes repas ou tes favoris : il a été archivé. ${FIND_ARCHIVED}`,
      });
      setConfirming(false);
      onClose();
    } catch (error) {
      setDeleteError(userMessage(error));
      setDeleting(false);
    }
  }

  return (
    <>
      <Sheet
        open={open}
        title={food ? 'Modifier l’aliment' : 'Nouvel aliment'}
        busy={isSubmitting || archiving}
        onClose={onClose}
        footer={
          <div className="flex flex-col gap-2">
            {formError && <FormAlert tone="error">{formError}</FormAlert>}
            <Button type="submit" form={formId} loading={isSubmitting} disabled={archiving}>
              Enregistrer
            </Button>
            {food && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="ghost"
                  loading={archiving}
                  disabled={isSubmitting}
                  onClick={() => void toggleArchived()}
                >
                  {food.archived ? 'Désarchiver' : 'Archiver'}
                </Button>
                <Button
                  variant="ghost"
                  disabled={isSubmitting || archiving}
                  onClick={() => {
                    setDeleteError(null);
                    setConfirming(true);
                  }}
                >
                  Supprimer
                </Button>
              </div>
            )}
          </div>
        }
      >
        <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <TextField
            label="Nom"
            autoComplete="off"
            maxLength={MAX_NAME_LENGTH}
            error={errors.name?.message}
            {...register('name')}
          />
          <SelectField
            label="Catégorie"
            options={CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register('category')}
          />
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">Valeurs pour 100 g</legend>
            <div className="grid grid-cols-2 gap-3">
              {BASE_NUTRIENTS.map((key) => (
                <TextField
                  key={key}
                  label={unitLabel(key)}
                  inputMode={key === 'kcal' ? 'numeric' : 'decimal'}
                  autoComplete="off"
                  error={errors[key]?.message}
                  {...register(key)}
                />
              ))}
              {EXTRA_NUTRIENTS.map((key) => (
                <TextField
                  key={key}
                  label={unitLabel(key)}
                  inputMode="decimal"
                  autoComplete="off"
                  hint="Facultatif"
                  error={errors[key]?.message}
                  {...register(key)}
                />
              ))}
            </div>
          </fieldset>
          <TextField
            label="Portion habituelle (g)"
            inputMode="decimal"
            autoComplete="off"
            hint="Facultatif. Les liquides en grammes : 1 ml ≈ 1 g."
            error={errors.defaultPortionG?.message}
            {...register('defaultPortionG')}
          />
        </form>
      </Sheet>
      <ConfirmDialog
        open={confirming}
        title="Supprimer cet aliment ?"
        confirmLabel="Supprimer"
        danger
        pending={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onClose={() => setConfirming(false)}
      >
        S’il est utilisé dans un repas ou un favori, il sera archivé : il disparaîtra de la
        recherche, sans changer tes repas.
      </ConfirmDialog>
    </>
  );
}
