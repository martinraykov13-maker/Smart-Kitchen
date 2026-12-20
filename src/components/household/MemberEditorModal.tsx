import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { GOAL_OPTIONS } from '../../data/recipes';
import { normaliseText } from '../../lib/format';
import type { FitnessGoal, HouseholdMember } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import { Modal } from '../ui/Modal';
import { SafetyProfilePicker, applyConditionToggle, applyCustomExclusion } from '../ui/SafetyProfilePicker';

/** Add or edit one household member (Ultra). Their needs feed the family planner. */
export function MemberEditorModal() {
  const open = useUiStore((state) => state.memberEditorOpen);
  const editingMemberId = useUiStore((state) => state.editingMemberId);
  const close = useUiStore((state) => state.closeMemberEditor);

  const household = useAppStore((state) => state.profile.household);
  const addHouseholdMember = useAppStore((state) => state.addHouseholdMember);
  const updateHouseholdMember = useAppStore((state) => state.updateHouseholdMember);
  const removeHouseholdMember = useAppStore((state) => state.removeHouseholdMember);
  const addToast = useAppStore((state) => state.addToast);

  const editing = editingMemberId ? household.find((member) => member.id === editingMemberId) ?? null : null;

  const [name, setName] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('maintain');
  const [conditionIds, setConditionIds] = useState<string[]>([]);
  const [customExclusions, setCustomExclusions] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? '');
    setGoal(editing?.goal ?? 'maintain');
    setConditionIds(editing ? [...editing.conditionIds] : []);
    setCustomExclusions(editing ? [...editing.customExclusions] : []);
    // Only reset when the editor opens or targets a different member.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingMemberId]);

  const safety = { conditionIds, customExclusions };
  const memberNumber = household.length + 2;
  const slotsUsed = household.length + 1; // includes the primary profile

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim().slice(0, 30) || editing?.name || `Household member ${memberNumber}`;

    if (editing) {
      const result = updateHouseholdMember({
        ...editing,
        name: cleanName,
        goal,
        conditionIds,
        customExclusions,
      });
      if (result.ok) {
        addToast(`${cleanName}'s needs were updated. Regenerate your meal plan to apply them.`, 'success');
        close();
      }
      return;
    }

    const nextMember: Omit<HouseholdMember, 'id'> = {
      name: cleanName,
      goal,
      conditionIds,
      customExclusions,
    };
    const result = addHouseholdMember(nextMember);
    if (result.ok) {
      close();
      return;
    }
    if (result.reason === 'max') {
      addToast('A household can have up to 5 members in total, including you.', 'warning');
    } else if (result.reason === 'tier') {
      addToast('Household members are part of Family & Ultra.', 'info');
    }
  }

  function handleRemove() {
    if (!editing) return;
    removeHouseholdMember(editing.id);
    addToast(`${editing.name} was removed from your household.`, 'info');
    close();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={editing ? 'Edit household member' : 'Add household member'}
      description="Their allergies, medical needs and goal are combined with yours for family meal plans. Safety is always free."
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          {editing ? (
            <button type="button" onClick={handleRemove} className="btn-secondary justify-center text-coral-600 hover:bg-coral-50">
              Remove member
            </button>
          ) : (
            <span className="hidden items-center gap-1.5 text-xs font-medium text-slate-400 sm:flex">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {slotsUsed} of 5 household slots used
            </span>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button type="button" onClick={close} className="btn-secondary justify-center">
              Cancel
            </button>
            <button type="submit" form="member-editor-form" className="btn-primary justify-center">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {editing ? 'Save changes' : 'Add to household'}
            </button>
          </div>
        </div>
      }
    >
      <form id="member-editor-form" onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
          <div>
            <label htmlFor="member-name" className="label">
              Name or nickname
            </label>
            <input
              id="member-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="input"
              placeholder={`Household member ${memberNumber}`}
              maxLength={30}
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="member-goal" className="label">
              Fitness goal
            </label>
            <select
              id="member-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value as FitnessGoal)}
              className="input"
            >
              {GOAL_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.emoji} {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Their safety needs</h3>
          <SafetyProfilePicker
            safety={safety}
            onToggle={(conditionId) => setConditionIds((previous) => applyConditionToggle({ conditionIds: previous, customExclusions }, conditionId).conditionIds)}
            onAddCustom={(raw) => {
              const next = applyCustomExclusion({ conditionIds, customExclusions }, raw);
              if (!next) {
                addToast('Type at least 2 characters, or that exclusion is already listed.', 'info');
                return false;
              }
              setCustomExclusions(next.customExclusions);
              return true;
            }}
            onRemoveCustom={(raw) =>
              setCustomExclusions((previous) => previous.filter((item) => normaliseText(item) !== normaliseText(raw)))
            }
            maxListHeightClass="max-h-[300px]"
          />
        </div>
      </form>
    </Modal>
  );
}
