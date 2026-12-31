import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '@iconify/react';
import plus from '@iconify-icons/lucide/plus';
import trash2 from '@iconify-icons/lucide/trash-2';
import {
  durations,
  motionTransition,
  PresenceSurface,
  useAppReducedMotion,
  variants,
} from '@/shared/components/animations';
import { zodResolver } from '@hookform/resolvers/zod';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { EntityForm } from '@/admin/feature/core-settings/components/EntityForm';
import {
  operatingStates,
  // organizationUnits,
} from '@/admin/feature/core-settings/data/coreSettingsData';
import {
  entityEditSchema,
  entitySchema,
  structureChildSchema,
} from '@/admin/validations/core-settings/schemas';

import { useOrganizationStructure } from '@/admin/feature/core-settings/hooks/useOrganizationStructure';
import { useCreateEntity } from '@/admin/feature/core-settings/hooks/useCreateEntity';
import { useUnitRecord } from '@/admin/feature/core-settings/hooks/useUnitRecord';
import { useSaveChildUnit } from '@/admin/feature/core-settings/hooks/useSaveChildUnit';
import { useDeleteUnit } from '@/admin/feature/core-settings/hooks/useDeleteUnit';
import { useUnitEditRequest } from '@/admin/feature/core-settings/hooks/useUnitEditRequest';
import { StructureChildForm } from '@/admin/feature/core-settings/components/StructureChildForm';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';

const kindByForm = {
  entity: 'Entity',
  subEntity: 'Sub-entity',
  cell: 'Cell',
};

const formByKind = {
  Entity: 'entity',
  'Sub-entity': 'subEntity',
  Cell: 'cell',
};

function StructureIcon({ kind }) {
  if (kind === 'Cell') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2m1-6a4 4 0 0 1 5 4v2" />
      </svg>
    );
  }

  if (kind === 'Sub-entity') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M12 7v5M5 16v-4h14v4" />
    </svg>
  );
}

function countKind(nodes, kind) {
  return nodes.reduce(
    (count, node) => count + (node.kind === kind ? 1 : 0) + countKind(node.children ?? [], kind),
    0,
  );
}

function expansionKey(kind, id) {
  return `${kind}:${String(id)}`;
}

function getStatus(node, loading = false) {
  if (node.deactivated) return 'Deactivated';
  if (node.active === null) return 'Not specified';
  if (typeof node.active !== 'boolean') return loading ? 'Loading' : 'Not loaded';
  return node.active ? 'Active' : 'Inactive';
}

function findPath(nodes, nodeId, parents = []) {
  for (const node of nodes) {
    const path = [...parents, node];
    if (node.id === nodeId) return path;
    const nestedPath = findPath(node.children ?? [], nodeId, path);
    if (nestedPath.length) return nestedPath;
  }

  return [];
}

function getEntityDeleteDescription(entity) {
  const subEntityCount = countKind(entity.children ?? [], 'Sub-entity');
  const cellCount = countKind(entity.children ?? [], 'Cell');
  const linkedCount = subEntityCount + cellCount;
  const subEntityLabel = subEntityCount === 1 ? 'sub-entity' : 'sub-entities';
  const cellLabel = cellCount === 1 ? 'cell' : 'cells';

  return `Are you sure? ${subEntityCount} ${subEntityLabel} and ${cellCount} ${cellLabel} ${
    linkedCount === 1 ? 'is' : 'are'
  } linked to this entity.`;
}

function getDeleteDescription(unit) {
  if (unit.kind === 'Entity') return getEntityDeleteDescription(unit);
  if (unit.kind === 'Sub-entity') {
    const cellCount = countKind(unit.children ?? [], 'Cell');
    return `Are you sure? ${cellCount} ${cellCount === 1 ? 'cell is' : 'cells are'} linked to this sub-entity.`;
  }
  return 'Are you sure you want to delete this cell?';
}

function getDefaults(kind, node, parent) {
  if (kind === 'entity') {
    return {
      name: node?.name ?? '',
      code: node?.code ?? '',
      sameAddress: false,
      address: node?.address ?? '',
      pinCode: node?.pinCode ?? '',
      city: node?.city ?? '',
      state: node?.stateCode ?? '',
      phone: node?.phone ?? '',
      email: node?.email ?? '',
      useOrganizationBranding: node?.useOrganizationBranding ?? true,
      website: node?.website ?? '',
      logo: undefined,
    };
  }

  return {
    name: node?.name ?? '',
    code: node?.code ?? '',
    active: node ? node.active : true,
    headId: node?.headId == null ? '' : String(node.headId),
    parentId: parent?.id ?? '',
  };
}

function formatCreatedDate(value) {
  if (!value) return value;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?=$|T| )/.exec(value);
  if (!match) return value;
  const [, year, month, day] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== `${year}-${month}-${day}`)
    return value;
  return `${day}-${month}-${year}`;
}

function getNodeSummary(node) {
  if (node.kind === 'Entity') {
    const location = [node.city, node.state].filter(Boolean).join(', ');
    return [node.code, location || node.address].filter(Boolean).join(' · ');
  }
  if (node.kind === 'Sub-entity') {
    const cellCount = (node.children ?? []).filter((child) => child.kind === 'Cell').length;
    const head = node.headId != null ? `Head ID: ${node.headId}` : 'Head not assigned';
    return [node.code, head, `${cellCount} ${cellCount === 1 ? 'cell' : 'cells'}`]
      .filter(Boolean)
      .join(' · ');
  }
  return [node.code, node.headId != null ? `Head ID: ${node.headId}` : 'Head not assigned']
    .filter(Boolean)
    .join(' · ');
}

export default function EntitiesPage() {
  const { showToast } = useToast();
  const { selectedOrganization: headerOrganization } = useOutletContext() ?? {};
  const { create: createEntity, beginSave, endSave } = useCreateEntity();
  const { save: saveChildUnit } = useSaveChildUnit();
  const { remove: deleteUnit } = useDeleteUnit();
  const [isSavingEntity, setIsSavingEntity] = useState(false);
  const [savingOrganization, setSavingOrganization] = useState(null);
  const [editingTreeId, setEditingTreeId] = useState(null);

  const organizationEncryptedId = headerOrganization?.encryptedId ?? null;
  const editRequest = useUnitEditRequest(organizationEncryptedId);
  const currentOrganizationScope = useRef(organizationEncryptedId);
  useEffect(() => {
    currentOrganizationScope.current = organizationEncryptedId;
  }, [organizationEncryptedId]);
  const {
    organizationUnits: apiOrganizationUnits,
    loading,
    error,
    refreshOrganizationStructure,
  } = useOrganizationStructure(organizationEncryptedId);

  const [organizations, setOrganizations] = useState([]);

  const [units, setUnits] = useState([]);

  const [selectedOrganizationId, setSelectedOrganizationId] = useState(null);

  const [selectedId, setSelectedId] = useState(null);

  const [expandedNodeIds, setExpandedNodeIds] = useState(() => new Set());
  const selectedOrganization =
    organizations.find((company) => company.id === selectedOrganizationId) ?? null;

  const [expandedCardId, setExpandedCardId] = useState(null);
  const [search, setSearch] = useState('');
  const [activeDraft, setActiveDraft] = useState(null);
  const [deletingUnit, setDeletingUnit] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [savedUnitSelection, setSavedUnitSelection] = useState(null);
  const [structureSnapshot, setStructureSnapshot] = useState({
    data: null,
    encryptedId: organizationEncryptedId,
  });

  if (
    structureSnapshot.data !== apiOrganizationUnits ||
    structureSnapshot.encryptedId !== organizationEncryptedId
  ) {
    setStructureSnapshot({ data: apiOrganizationUnits, encryptedId: organizationEncryptedId });
    if (structureSnapshot.encryptedId !== organizationEncryptedId) {
      setExpandedCardId(null);
      setDeletingUnit(null);
      setDeleteError('');
      setEditingTreeId(null);
      setPendingAction(null);
      setNotice('');
      if (activeDraft?.nodeId || (activeDraft && activeDraft.kind !== 'entity'))
        setActiveDraft(null);
    }
    if (!apiOrganizationUnits?.length) {
      setOrganizations([]);
      setUnits([]);
      setSelectedOrganizationId(null);
      setSelectedId(null);
      setExpandedNodeIds(new Set());
    } else {
      // Store all companies
      setOrganizations(apiOrganizationUnits);

      // Select the first company by default
      setSelectedOrganizationId((previous) =>
        apiOrganizationUnits.some((company) => company.id === previous)
          ? previous
          : apiOrganizationUnits[0].id,
      );

      // Keep all entities available for existing search/path functions
      const allEntities = apiOrganizationUnits.flatMap((company) => company.children ?? []);

      setUnits(allEntities);

      setSelectedId((previous) =>
        previous === 'draft'
          ? null
          : findPath(allEntities, previous).length
            ? previous
            : (allEntities[0]?.id ?? null),
      );

      // Expand all company and entity nodes
      setExpandedNodeIds(
        new Set(
          apiOrganizationUnits.flatMap((company) => [
            expansionKey('Organization', company.id),
            ...(company.children ?? []).map((entity) => expansionKey(entity.kind, entity.id)),
          ]),
        ),
      );
    }
  }
  // Apply after the query snapshot so its default selection cannot overwrite the saved entity.
  if (
    savedUnitSelection &&
    (savedUnitSelection.scope !== organizationEncryptedId ||
      savedUnitSelection.structure === apiOrganizationUnits)
  ) {
    setSavedUnitSelection(null);
    if (savedUnitSelection.scope === organizationEncryptedId) {
      setSelectedId(savedUnitSelection.id);
      if (savedUnitSelection.expandedKeys) {
        setExpandedNodeIds((current) => new Set([...current, ...savedUnitSelection.expandedKeys]));
      }
    }
  }
  const isNewEntity = activeDraft?.kind === 'entity' && !activeDraft.nodeId;
  const draftOrganization =
    activeDraft?.kind === 'entity'
      ? isSavingEntity
        ? savingOrganization
        : selectedOrganization
      : null;
  const draftOrganizationName = isSavingEntity
    ? savingOrganization?.name
    : selectedOrganization?.name;
  const canCreateEntity = Boolean(
    !loading &&
    !error &&
    typeof selectedOrganization?.id === 'number' &&
    Number.isFinite(selectedOrganization.id) &&
    typeof selectedOrganization.name === 'string' &&
    selectedOrganization.name.trim(),
  );
  const organizationName = isNewEntity
    ? (draftOrganizationName ?? 'Select company')
    : (selectedOrganization?.name ?? 'Select company');
  const displayedOrganizationId = isNewEntity ? draftOrganization?.id : selectedOrganizationId;
  const hasOrganizationAddress = Boolean(
    draftOrganization?.address &&
    Object.values(draftOrganization.address).every((value) => value.length > 0),
  );
  const reduced = useAppReducedMotion();
  const formKind = activeDraft?.kind ?? 'entity';
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty, dirtyFields },
  } = useForm({
    resolver: zodResolver(
      formKind === 'entity'
        ? activeDraft?.nodeId
          ? entityEditSchema
          : entitySchema
        : structureChildSchema,
    ),
    defaultValues: getDefaults('entity'),
  });
  const formValues = useWatch({ control });
  const sameAddress = useWatch({ control, name: 'sameAddress' });
  const useOrganizationBranding = useWatch({ control, name: 'useOrganizationBranding' });
  const searchTerm = search.trim().toLowerCase();
  const selectedPath = useMemo(() => findPath(units, selectedId), [units, selectedId]);
  const expandedPath = findPath(units, expandedCardId);
  const expandedNode = expandedPath.slice(-1)[0];
  const unitDetails = useUnitRecord(selectedOrganizationId, expandedNode, {
    entityId: expandedPath.find((node) => node.kind === 'Entity')?.recordId,
    subEntityId: expandedPath.find((node) => node.kind === 'Sub-entity')?.recordId,
  });
  const hasUnverifiedAssets = Boolean(
    unitDetails.record && (unitDetails.record.logo != null || unitDetails.record.stamp != null),
  );
  const entityCount = countKind(units, 'Entity');
  const subEntityCount = countKind(units, 'Sub-entity');
  const cellCount = countKind(units, 'Cell');

  const filteredUnits = useMemo(
    () =>
      units.filter((unit) => {
        const matchesNode = (node) =>
          node.name.toLowerCase().includes(searchTerm) || (node.children ?? []).some(matchesNode);
        return !searchTerm || matchesNode(unit);
      }),
    [searchTerm, units],
  );

  const draftNode = activeDraft
    ? {
        id: activeDraft.nodeId ?? 'draft',
        kind: kindByForm[activeDraft.kind],
        name: formValues?.name || `Add ${kindByForm[activeDraft.kind].toLowerCase()}`,
        code: formValues?.code,
        head: formValues?.head,
        active: formValues?.active,
        address: formValues?.address,
        city: formValues?.city,
        state: formValues?.state,
        children: activeDraft.node?.children ?? [],
      }
    : null;

  const draftParentPath = activeDraft?.parentId ? findPath(units, activeDraft.parentId) : [];
  const displayPath = activeDraft
    ? activeDraft.nodeId
      ? findPath(units, activeDraft.nodeId).map((node) =>
          node.id === activeDraft.nodeId ? draftNode : node,
        )
      : [...draftParentPath, draftNode]
    : selectedPath;

  const openDraft = (kind, parent, node, organization = selectedOrganization, preparedRecord) => {
    if (node) {
      if (
        !preparedRecord &&
        (unitDetails.loading ||
          unitDetails.error ||
          hasUnverifiedAssets ||
          !unitDetails.record ||
          expandedNode?.id !== node.id ||
          unitDetails.record.recordId !== node.recordId)
      ) {
        setNotice(`Load this ${kindByForm[kind].toLowerCase()} successfully before editing.`);
        return;
      }
      try {
        node = { ...node, ...(preparedRecord ?? unitDetails.getRecordForEdit()) };
      } catch (error) {
        setNotice(error?.message || 'Unable to load unit details for editing.');
        return;
      }
    }
    reset(getDefaults(kind, node, parent));
    setActiveDraft({
      kind,
      parentId: parent?.id ?? null,
      nodeId: node?.id ?? null,
      organizationId: organization?.id ?? selectedOrganizationId,
      organizationName: node?.organizationName ?? organization?.name ?? organizationName,
      node,
    });
    setPendingAction(null);
    setNotice('');
    if (node) setSelectedId(node.id);
    else if (parent) setSelectedId(parent.id);
    else setSelectedId('draft');

    if (parent) {
      const parentPath = findPath(units, parent.id);
      setExpandedNodeIds(
        (current) =>
          new Set([
            ...current,
            expansionKey(parent.kind, parent.id),
            ...parentPath.map((item) => expansionKey(item.kind, item.id)),
          ]),
      );
    }
  };

  const runPendingAction = (action) => {
    if (!action) return;
    if (action.type === 'select') {
      if (action.organizationId != null) setSelectedOrganizationId(action.organizationId);
      setSelectedId(action.id);
      setExpandedCardId(action.id);
    } else if (action.type === 'expand') {
      setSelectedId(action.id);
      setExpandedCardId(action.id);
    } else if (action.type === 'close') {
      setExpandedCardId(null);
    } else if (action.type === 'treeEdit') {
      const path = findPath(units, action.id);
      const node = path[path.length - 1];
      setActiveDraft(null);
      setPendingAction(null);
      if (node) startTreeEdit(node, path[path.length - 2], action.organizationId);
      else setNotice('The selected unit is no longer available.');
      return;
    } else if (action.type === 'delete') {
      const node = findPath(units, action.id).slice(-1)[0];
      setActiveDraft(null);
      setPendingAction(null);
      if (node) {
        setDeleteError('');
        setDeletingUnit({ node, organizationId: action.organizationId });
      } else setNotice('The selected unit is no longer available.');
      return;
    } else if (action.type === 'newDraft') {
      const parentPath = action.parentId ? findPath(units, action.parentId) : [];
      const targetPath = action.nodeId ? findPath(units, action.nodeId) : [];
      const targetNode = targetPath[targetPath.length - 1] ?? null;
      if (action.organization) setSelectedOrganizationId(action.organization.id);
      openDraft(action.kind, parentPath[parentPath.length - 1], targetNode, action.organization);
      return;
    }
    setActiveDraft(null);
    setPendingAction(null);
  };

  const requestSelection = (id, organizationId) => {
    if (isSavingEntity) return;
    editRequest.cancel();
    setEditingTreeId(null);
    if (activeDraft && isDirty) {
      setPendingAction({ type: 'select', id, organizationId });
      return;
    }
    setActiveDraft(null);
    setPendingAction(null);
    setSelectedOrganizationId(organizationId);
    setSelectedId(id);
    setExpandedCardId(id);
  };

  const requestOpenDraft = (kind, parent, node) => {
    if (isSavingEntity) return;
    editRequest.cancel();
    setEditingTreeId(null);
    if (activeDraft && isDirty) {
      setPendingAction({
        type: 'newDraft',
        kind,
        parentId: parent?.id ?? null,
        nodeId: node?.id ?? null,
      });
      return;
    }
    openDraft(kind, parent, node);
  };

  const startTreeEdit = async (node, parent, organizationId) => {
    const path = findPath(units, node.id);
    const organization = organizations.find((item) => item.id === organizationId);
    const requestId = editRequest.begin();
    const scope = {
      entityId: path.find((item) => item.kind === 'Entity')?.recordId,
      subEntityId: path.find((item) => item.kind === 'Sub-entity')?.recordId,
    };
    setEditingTreeId(node.id);
    setActiveDraft(null);
    setPendingAction(null);
    setSelectedOrganizationId(organizationId);
    setSelectedId(node.id);
    setExpandedCardId(node.id);
    setNotice('');
    try {
      const record = await unitDetails.loadRecordForEdit(organizationId, node, scope);
      if (!editRequest.isCurrent(requestId, organizationEncryptedId)) return;
      if (node.kind === 'Entity' && (record.logo != null || record.stamp != null)) {
        setNotice(
          'Editing entities with an existing logo or stamp requires a verified asset-retention contract.',
        );
        return;
      }
      const prepared = unitDetails.prepareRecordForEdit(organizationId, node, record, scope);
      openDraft(formByKind[node.kind], parent, node, organization, prepared);
    } catch (error) {
      if (editRequest.isCurrent(requestId, organizationEncryptedId)) {
        setNotice(error?.message || 'Unable to load unit details for editing.');
      }
    } finally {
      if (editRequest.isCurrent(requestId, organizationEncryptedId)) setEditingTreeId(null);
    }
  };

  const requestTreeEdit = (node, parent, organizationId) => {
    if (isSavingEntity) return;
    if (activeDraft && isDirty) {
      setPendingAction({ type: 'treeEdit', id: node.id, organizationId });
      return;
    }
    startTreeEdit(node, parent, organizationId);
  };

  const requestDeleteUnit = (node, organizationId) => {
    if (isSavingEntity) return;
    editRequest.cancel();
    setEditingTreeId(null);
    if (activeDraft && isDirty) {
      setPendingAction({ type: 'delete', id: node.id, organizationId });
      return;
    }
    setDeleteError('');
    setDeletingUnit({ node, organizationId });
  };

  const toggleExpandedNode = (id) => {
    setExpandedNodeIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleCard = (node) => {
    if (isSavingEntity) return;
    editRequest.cancel();
    setEditingTreeId(null);
    if (activeDraft && isDirty && activeDraft.nodeId !== node.id) {
      setPendingAction({ type: 'expand', id: node.id });
      return;
    }
    if (activeDraft?.nodeId === node.id) {
      if (isDirty) setPendingAction({ type: 'close' });
      else {
        setActiveDraft(null);
        setExpandedCardId(null);
      }
      return;
    }
    setActiveDraft(null);
    setSelectedId(node.id);
    setExpandedCardId((current) => (current === node.id ? null : node.id));
  };

  const cancelDraft = () => {
    if (isSavingEntity) return;
    if (isDirty) {
      setPendingAction({ type: 'close' });
      return;
    }
    setActiveDraft(null);
    setPendingAction(null);
  };

  const handleSameAddressChange = (event) => {
    if (!isNewEntity && event.target.checked) {
      const address = draftOrganization?.address;
      setValue(
        'address',
        hasOrganizationAddress
          ? [address.address, address.pinCode, address.city, address.state].join(', ')
          : '',
        { shouldDirty: true },
      );
    } else if (!event.target.checked) {
      for (const field of ['address', 'pinCode', 'city', 'state']) {
        setValue(field, '', { shouldDirty: true });
      }
    }
  };

  const saveDraft = async (values, continuation = 'close') => {
    if (!activeDraft) return;
    if (activeDraft.kind === 'entity') {
      const editing = Boolean(activeDraft.nodeId);
      if (isSavingEntity) return;
      const organization = editing ? selectedOrganization : draftOrganization;
      if (!canCreateEntity || !organization) {
        setNotice(
          'Select a company with a valid organization ID in Search units before adding an entity.',
        );
        return;
      }
      if (values.sameAddress && !hasOrganizationAddress) {
        setError('sameAddress', {
          type: 'validate',
          message: 'Organization address is incomplete. Uncheck this box and enter an address.',
        });
        return;
      }
      const state =
        editing || values.sameAddress
          ? null
          : operatingStates.find((item) => item.shortCode === values.state);
      if (!editing && !values.sameAddress && !state) {
        setError('state', { type: 'validate', message: 'Select a valid state.' });
        return;
      }
      const previousEntityIds = new Set(
        (organization.children ?? []).map((entity) => String(entity.id)),
      );
      const address = editing
        ? { address: values.address }
        : values.sameAddress
          ? organization.address
          : {
              address: values.address,
              pinCode: values.pinCode,
              city: values.city,
              state: state.name,
            };
      if (!beginSave()) return;
      setSavingOrganization(organization);
      setIsSavingEntity(true);
      try {
        const title = await createEntity({
          ...(editing ? activeDraft.node : {}),
          organizationId: organization.id,
          organizationName: organization.name,
          name: values.name,
          code: values.code,
          phone: values.phone,
          email: values.email,
          ...address,
          useOrganizationBranding: values.useOrganizationBranding,
          logo: values.logo,
        });
        showToast({ type: 'success', title, description: `Organization: ${organization.name}` });
        setActiveDraft(null);
        setPendingAction(null);
        if (currentOrganizationScope.current !== organizationEncryptedId) return;
        const refreshed = await refreshOrganizationStructure();
        if (currentOrganizationScope.current !== organizationEncryptedId) return;
        if (!refreshed) {
          setSelectedId(null);
          setNotice(
            'Entity saved, but the structure could not be refreshed. Reload before retrying.',
          );
        } else if (continuation === 'pending') {
          runPendingAction(pendingAction);
        } else {
          const company = refreshed.find((item) => item.id === organization.id);
          const newEntities = (company?.children ?? []).filter(
            (entity) =>
              entity.id != null &&
              (editing
                ? entity.recordId === activeDraft.node.recordId
                : !previousEntityIds.has(String(entity.id)) &&
                  entity.name?.trim() === values.name.trim()),
          );
          const entity = newEntities.length === 1 ? newEntities[0] : null;
          setSavedUnitSelection({
            scope: organizationEncryptedId,
            structure: refreshed,
            id: entity?.id ?? null,
          });
          if (entity) {
            setSelectedOrganizationId(organization.id);
            setSearch('');
            setExpandedNodeIds(
              (current) =>
                new Set([
                  ...current,
                  expansionKey('Organization', organization.id),
                  expansionKey(entity.kind, entity.id),
                ]),
            );
            setExpandedCardId(editing || continuation === 'child' ? entity.id : null);
            setNotice(
              continuation === 'child'
                ? 'Entity saved. You can now add a sub-entity to the selected entity.'
                : '',
            );
          } else {
            setNotice(
              'Entity saved, but it could not be uniquely identified in the refreshed list. Select it in Search units.',
            );
          }
        }
      } catch (error) {
        showToast({ type: 'error', title: error?.message || 'Failed to save entity.' });
      } finally {
        endSave();
        setIsSavingEntity(false);
        setSavingOrganization(null);
      }
      return;
    }
    if (isSavingEntity) return;
    const draft = activeDraft;
    const editing = Boolean(draft.nodeId);
    const path = findPath(units, draft.parentId);
    const parent = path.slice(-1)[0];
    const entity = path.find((node) => node.kind === 'Entity');
    const organization = selectedOrganization;
    const label = kindByForm[draft.kind];
    if (
      !canCreateEntity ||
      !organization ||
      !parent ||
      parent.kind !== (draft.kind === 'cell' ? 'Sub-entity' : 'Entity') ||
      ![parent.recordId, entity?.recordId].every(
        (id) => typeof id === 'number' && Number.isFinite(id),
      )
    ) {
      setNotice(
        `Select a valid company and parent in Search units before saving this ${label.toLowerCase()}.`,
      );
      return;
    }
    const previousIds = new Set((parent.children ?? []).map((node) => node.id));
    const unit = {
      ...(editing
        ? draft.node
        : {
            isDefault: false,
            deactivated: null,
            createdByUser: null,
            createdDate: null,
            sourceId: null,
            headId: null,
          }),
      organizationId: organization.id,
      entityId: entity.recordId,
      ...(draft.kind === 'cell'
        ? { subEntityId: editing ? draft.node.subEntityId : parent.recordId }
        : {}),
      name: values.name,
      code: values.code || null,
      active: editing && !dirtyFields.active ? draft.node.active : values.active,
      headId:
        editing && !dirtyFields.headId
          ? draft.node.headId
          : values.headId
            ? Number(values.headId)
            : null,
    };
    if (!beginSave()) return;
    setSavingOrganization(organization);
    setIsSavingEntity(true);
    try {
      const title = await saveChildUnit({ kind: draft.kind, unit });
      showToast({ type: 'success', title, description: `Organization: ${organization.name}` });
      setActiveDraft(null);
      setPendingAction(null);
      if (currentOrganizationScope.current !== organizationEncryptedId) return;
      const refreshed = await refreshOrganizationStructure();
      if (currentOrganizationScope.current !== organizationEncryptedId) return;
      if (!refreshed) {
        setSelectedId(null);
        setNotice(
          `${label} saved, but the structure could not be refreshed. Reload before retrying.`,
        );
        return;
      }
      if (continuation === 'pending') {
        runPendingAction(pendingAction);
        return;
      }
      const company = refreshed.find((item) => item.id === organization.id);
      const refreshedParent = findPath(company?.children ?? [], parent.id).slice(-1)[0];
      const matches = (refreshedParent?.children ?? []).filter(
        (node) =>
          typeof node.recordId === 'number' &&
          Number.isFinite(node.recordId) &&
          (editing
            ? node.recordId === draft.node.recordId
            : !previousIds.has(node.id) && node.name?.trim() === values.name.trim()),
      );
      const saved = matches.length === 1 ? matches[0] : null;
      const savedPath = saved ? findPath(company.children ?? [], saved.id) : [];
      setSavedUnitSelection({
        scope: organizationEncryptedId,
        structure: refreshed,
        id: saved?.id ?? null,
        expandedKeys: [
          expansionKey('Organization', organization.id),
          ...savedPath.map((node) => expansionKey(node.kind, node.id)),
        ],
      });
      if (!saved) {
        setNotice(
          `${label} saved, but it could not be uniquely identified in the refreshed list. Select it in Search units.`,
        );
        return;
      }
      setSelectedOrganizationId(organization.id);
      setSearch('');
      setExpandedCardId(saved.id);
      setNotice('');
      if (continuation === 'child' && draft.kind === 'subEntity') {
        openDraft('cell', saved, null, company);
      } else if (continuation === 'another' && draft.kind === 'cell') {
        openDraft('cell', refreshedParent, null, company);
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: error?.message || `Failed to save ${label.toLowerCase()}.`,
      });
    } finally {
      endSave();
      setIsSavingEntity(false);
      setSavingOrganization(null);
    }
  };

  const requestAddEntity = () => {
    if (isSavingEntity) return;
    editRequest.cancel();
    setEditingTreeId(null);
    const company = selectedOrganization;
    if (!canCreateEntity) {
      setNotice(
        'Select a company with a valid organization ID in Search units before adding an entity.',
      );
      return;
    }
    if (activeDraft && isDirty) {
      setPendingAction({
        type: 'newDraft',
        kind: 'entity',
        parentId: null,
        nodeId: null,
        organization: company,
      });
      return;
    }
    setSelectedOrganizationId(company.id);
    openDraft('entity', null, null, company);
  };
  const confirmDeleteUnit = async () => {
    if (!deletingUnit || isSavingEntity || !beginSave()) return;
    const { node, organizationId } = deletingUnit;
    const scope = organizationEncryptedId;
    setIsSavingEntity(true);
    setDeleteError('');
    let confirmed = false;
    try {
      await deleteUnit({ kind: node.kind, encryptedId: node.encryptedId, organizationId });
      confirmed = true;
      setDeletingUnit(null);
      showToast({ type: 'success', title: `${node.kind} deleted` });
      if (currentOrganizationScope.current !== scope) return;
      const deletedPath = findPath(units, selectedId);
      if (deletedPath.some((item) => item.id === node.id)) {
        setExpandedCardId(null);
      }
      if (activeDraft && findPath([node], activeDraft.nodeId ?? activeDraft.parentId).length) {
        setActiveDraft(null);
      }
      const refreshed = await refreshOrganizationStructure();
      if (currentOrganizationScope.current !== scope) return;
      if (!refreshed) {
        setSelectedId(null);
        setNotice(
          `${node.kind} deleted, but the structure could not be refreshed. Reload before continuing.`,
        );
      }
    } catch (error) {
      if (confirmed && currentOrganizationScope.current === scope) {
        setNotice(
          `${node.kind} deleted, but the structure could not be refreshed. Reload before continuing.`,
        );
      } else if (!confirmed && currentOrganizationScope.current === scope) {
        setDeleteError(error?.message || `${node.kind} deletion failed.`);
      }
    } finally {
      endSave();
      setIsSavingEntity(false);
    }
  };
  const requestAddSubEntity = (entity) => requestOpenDraft('subEntity', entity, null);
  const requestAddCell = (subEntity) => requestOpenDraft('cell', subEntity, null);

  const renderChildActions = (node, parent, organizationId) => (
    <div className="core-tree-row__actions" role="group" aria-label={`${node.name} actions`}>
      <Button
        variant="text"
        size="small"
        className="core-tree-action core-tree-action--edit"
        aria-label={`Edit ${node.name}`}
        title={`Edit ${node.kind.toLowerCase()}`}
        disabled={isSavingEntity || activeDraft?.nodeId === node.id || editingTreeId === node.id}
        onClick={() => requestTreeEdit(node, parent, organizationId)}
      >
        <PencilIcon />
      </Button>
      <Button
        variant="text"
        size="small"
        className="core-tree-action core-tree-action--add"
        aria-label={node.kind === 'Sub-entity' ? `Add cell to ${node.name}` : `Add to ${node.name}`}
        title={
          node.kind === 'Sub-entity'
            ? selectedOrganizationId === organizationId
              ? 'Add cell'
              : 'Select this organization to add a cell'
            : 'Add to cell'
        }
        disabled={
          isSavingEntity ||
          (node.kind === 'Sub-entity' && selectedOrganizationId !== organizationId)
        }
        onClick={() => {
          if (node.kind === 'Sub-entity') {
            requestAddCell(node);
          } else {
            showToast({
              type: 'warning',
              title: 'Add is not available for cells',
              description: 'Use the sub-entity action to add a cell.',
            });
          }
        }}
      >
        <Icon icon={plus} aria-hidden="true" />
      </Button>
      <Button
        variant="text"
        size="small"
        className="core-tree-action core-tree-action--delete"
        aria-label={`Delete ${node.name}`}
        title={`Delete ${node.kind.toLowerCase()}`}
        disabled={isSavingEntity}
        onClick={() => requestDeleteUnit(node, organizationId)}
      >
        <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
      </Button>
    </div>
  );

  const renderDraftRow = (kind, id) => (
    <button
      className="core-tree-item core-tree-item--new"
      type="button"
      key={id}
      onClick={() =>
        requestOpenDraft(
          kind,
          kind === 'entity' ? null : findPath(units, id.slice(id.indexOf(':') + 1)).slice(-1)[0],
          null,
        )
      }
    >
      <span className="core-tree-item__icon" aria-hidden="true">
        ＋
      </span>
      <span>New {kindByForm[kind].toLowerCase()}</span>
    </button>
  );

  const renderSubEntity = (subEntity, entity, organizationId, parentMatches) => {
    const key = expansionKey(subEntity.kind, subEntity.id);
    const isExpanded = expandedNodeIds.has(key) || Boolean(searchTerm);
    const matches =
      parentMatches || !searchTerm || subEntity.name.toLowerCase().includes(searchTerm);
    const visibleCells = (subEntity.children ?? []).filter(
      (cell) => !searchTerm || matches || cell.name.toLowerCase().includes(searchTerm),
    );

    return (
      <div className="core-tree-group" key={subEntity.id}>
        <div className="core-tree-row core-tree-row--nested">
          {subEntity.children?.length ? (
            <button
              className="core-tree-toggle"
              type="button"
              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${subEntity.name}`}
              aria-expanded={isExpanded}
              onClick={() => toggleExpandedNode(key)}
            >
              <span
                className={`core-entity-chevron core-entity-chevron--${isExpanded ? 'down' : 'right'}`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <span className="core-tree-toggle core-tree-toggle--empty" aria-hidden="true" />
          )}
          <button
            className={`core-tree-item core-tree-item--sub${selectedId === subEntity.id ? ' is-selected' : ''}`}
            type="button"
            aria-label={subEntity.name}
            aria-pressed={selectedId === subEntity.id}
            onClick={() => requestSelection(subEntity.id, organizationId)}
          >
            <span className="core-tree-item__icon" aria-hidden="true">
              <StructureIcon kind="Sub-entity" />
            </span>
            <span>{subEntity.name}</span>
            {subEntity.children?.length ? <small>{subEntity.children.length}</small> : null}
          </button>
          {renderChildActions(subEntity, entity, organizationId)}
        </div>
        <AnimatePresence initial={false}>
          {isExpanded ? (
            <PresenceSurface
              className="core-tree-nested"
              variant="collapse"
              duration={durations.collapse}
              style={{ overflow: 'hidden' }}
            >
              {visibleCells.map((cell) => (
                <div className="core-tree-row" key={cell.id}>
                  <button
                    className={`core-tree-item core-tree-item--cell${selectedId === cell.id ? ' is-selected' : ''}`}
                    type="button"
                    aria-label={cell.name}
                    aria-pressed={selectedId === cell.id}
                    onClick={() => requestSelection(cell.id, organizationId)}
                  >
                    <span className="core-tree-item__icon" aria-hidden="true">
                      <StructureIcon kind="Cell" />
                    </span>
                    <span>{cell.name}</span>
                  </button>
                  {renderChildActions(cell, subEntity, organizationId)}
                </div>
              ))}
              {activeDraft?.kind === 'cell' &&
              !activeDraft.nodeId &&
              activeDraft.parentId === subEntity.id
                ? renderDraftRow('cell', `cell:${subEntity.id}`)
                : null}
            </PresenceSurface>
          ) : null}
        </AnimatePresence>
      </div>
    );
  };

  const renderEntity = (entity, organizationId) => {
    const key = expansionKey(entity.kind, entity.id);
    const isExpanded = expandedNodeIds.has(key) || Boolean(searchTerm);
    const matches = !searchTerm || entity.name.toLowerCase().includes(searchTerm);
    const visibleChildren = (entity.children ?? []).filter(
      (child) =>
        !searchTerm ||
        matches ||
        child.name.toLowerCase().includes(searchTerm) ||
        (child.children ?? []).some((item) => item.name.toLowerCase().includes(searchTerm)),
    );

    return (
      <div className="core-tree-group" key={entity.id}>
        <div className={`core-tree-row${selectedId === entity.id ? ' is-selected' : ''}`}>
          <button
            className="core-tree-toggle"
            type="button"
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${entity.name}`}
            aria-expanded={isExpanded}
            onClick={() => toggleExpandedNode(key)}
          >
            <span
              className={`core-entity-chevron core-entity-chevron--${isExpanded ? 'down' : 'right'}`}
              aria-hidden="true"
            />
          </button>
          <button
            className={`core-tree-item core-tree-item--entity${selectedId === entity.id ? ' is-selected' : ''}`}
            type="button"
            aria-label={entity.name}
            aria-pressed={selectedId === entity.id}
            onClick={() => requestSelection(entity.id, organizationId)}
          >
            <span className="core-tree-item__icon" aria-hidden="true">
              <StructureIcon kind="Entity" />
            </span>
            <span>{entity.name}</span>
            {entity.children?.length ? <small>{entity.children.length}</small> : null}
          </button>
          <div
            className="core-tree-row__actions"
            role="group"
            aria-label={`${entity.name} actions`}
          >
            <Button
              variant="text"
              size="small"
              className="core-tree-action core-tree-action--edit"
              aria-label={`Edit ${entity.name}`}
              title="Edit entity"
              disabled={
                isSavingEntity || activeDraft?.nodeId === entity.id || editingTreeId === entity.id
              }
              onClick={() => requestTreeEdit(entity, null, organizationId)}
            >
              <PencilIcon />
            </Button>
            <Button
              variant="text"
              size="small"
              className="core-tree-action core-tree-action--add"
              aria-label={`Add sub-entity to ${entity.name}`}
              title={
                selectedOrganizationId === organizationId
                  ? 'Add sub-entity'
                  : 'Select this organization to add a sub-entity'
              }
              disabled={isSavingEntity || selectedOrganizationId !== organizationId}
              onClick={() => requestAddSubEntity(entity)}
            >
              <Icon icon={plus} aria-hidden="true" />
            </Button>
            <Button
              variant="text"
              size="small"
              className="core-tree-action core-tree-action--delete"
              aria-label={`Delete ${entity.name}`}
              title="Delete entity"
              disabled={isSavingEntity}
              onClick={() => requestDeleteUnit(entity, organizationId)}
            >
              <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {isExpanded ? (
            <PresenceSurface
              className="core-tree-nested"
              variant="collapse"
              duration={durations.collapse}
              style={{ overflow: 'hidden' }}
            >
              {visibleChildren.map((child) =>
                renderSubEntity(child, entity, organizationId, matches),
              )}
              {activeDraft?.kind === 'subEntity' &&
              !activeDraft.nodeId &&
              activeDraft.parentId === entity.id
                ? renderDraftRow('subEntity', `subEntity:${entity.id}`)
                : null}
            </PresenceSurface>
          ) : null}
        </AnimatePresence>
      </div>
    );
  };

  const parentPath = activeDraft?.parentId ? findPath(units, activeDraft.parentId) : [];
  const parentNode = parentPath[parentPath.length - 1];
  const parentLabel =
    activeDraft?.kind === 'cell'
      ? parentPath
          .slice(-2)
          .map((node) => node.name)
          .join(' › ')
      : [organizationName, parentNode?.name].filter(Boolean).join(' › ');
  const pendingTarget = pendingAction?.id
    ? findPath(units, pendingAction.id).slice(-1)[0]?.name
    : pendingAction?.type === 'select'
      ? (organizations.find((company) => company.id === pendingAction.organizationId)?.name ??
        'the organization')
      : pendingAction?.type === 'newDraft'
        ? `a new ${kindByForm[pendingAction.kind].toLowerCase()}`
        : 'the current screen';

  const renderDetails = (node, path) => {
    const parent = path[path.length - 2];
    const entity = path.find((item) => item.kind === 'Entity');
    const label = node.kind.toLowerCase();
    if (unitDetails.loading || unitDetails.error || !unitDetails.record) {
      return (
        <div className="core-structure-card__details" role={unitDetails.error ? 'alert' : 'status'}>
          <p>{unitDetails.error || `Loading ${label} details...`}</p>
          {unitDetails.error && node.encryptedId ? (
            <Button size="small" variant="text" onClick={() => unitDetails.refresh()}>
              Retry {label} details
            </Button>
          ) : null}
        </div>
      );
    }
    const record = unitDetails.record;
    let details;
    if (node.kind === 'Entity') {
      details = [
        ['Entity code', record.code],
        ['Organization', record.organizationName],
        ['Address', record.address],
        ['Phone', record.phone],
        ['Email', record.email],
        ['Status', record.deactivated ? 'Deactivated' : record.active ? 'Active' : 'Inactive'],
        ['Created', formatCreatedDate(record.createdDate)],
      ];
    } else if (node.kind === 'Sub-entity') {
      const cells = (node.children ?? []).filter((item) => item.kind === 'Cell');
      details = [
        ['Sub-entity code', record.code ?? '—'],
        ['Entity', parent?.name || '—'],
        ['Head ID', record.headId ?? 'Not assigned'],
        ['Status', getStatus(record)],
        ['Default', record.isDefault ? 'Yes' : 'No'],
        [
          'Cells',
          cells.length ? `${cells.length} · ${cells.map((item) => item.name).join(', ')}` : '0',
        ],
        ['Created', formatCreatedDate(record.createdDate) ?? 'Not provided'],
      ];
    } else {
      details = [
        ['Cell code', record.code ?? '—'],
        ['Sub-entity', record.subEntityId === null ? 'Not assigned' : parent?.name || '—'],
        ['Head ID', record.headId ?? 'Not assigned'],
        ['Status', getStatus(record)],
        ['Default', record.isDefault ? 'Yes' : 'No'],
        ['Created', formatCreatedDate(record.createdDate) ?? 'Not provided'],
      ];
    }

    return (
      <PresenceSurface
        className="core-structure-card__details"
        variant="collapse"
        duration={durations.collapse}
        style={{ overflow: 'hidden' }}
      >
        {node.kind === 'Entity' && hasUnverifiedAssets ? (
          <p role="status">
            Editing entities with an existing logo or stamp requires a verified asset-retention
            contract.
          </p>
        ) : null}
        <dl className="core-structure-card__detail-grid">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="core-structure-card__detail-actions">
          {node.kind === 'Entity' ? (
            <Button size="small" variant="secondary" onClick={() => requestAddSubEntity(node)}>
              ＋ Add sub-entity
            </Button>
          ) : null}
          {node.kind === 'Sub-entity' ? (
            <Button size="small" variant="secondary" onClick={() => requestAddCell(node)}>
              ＋ Add cell
            </Button>
          ) : null}
          {entity && node.kind === 'Cell' ? (
            <span className="core-muted">Part of {entity.name}</span>
          ) : null}
        </div>
      </PresenceSurface>
    );
  };

  return (
    <section className="core-page core-page--entity">
      <SetupProgress
        step={2}
        icon={<StructureIcon kind="Entity" />}
        previous={{ label: 'Organization profile', to: '/core-settings/company-profile?edit=1' }}
        next={{ label: 'Departments', to: '/core-settings/departments' }}
      />
      <header className="core-page-heading">
        <div>
          <h1>Entities, sub-entities and cells</h1>
          <p>
            {entityCount} entities · {subEntityCount} sub-entities · {cellCount} cells. Select any
            unit in the tree to see its layers.
          </p>
        </div>
        <div className="core-button-row">
          <Button
            variant="secondary"
            onClick={() => setNotice('Export is not connected in this preview.')}
          >
            Export
          </Button>
          <Button onClick={requestAddEntity}>＋ Add entity</Button>
        </div>
      </header>

      <div className="core-entity-layout">
        <StickySidebar className="core-panel core-entity-tree">
          <SearchInput
            className="core-search-field"
            label="Search units"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search units"
          />
          <div className="core-tree">
            {loading ? (
              <p className="core-muted" role="status">
                Loading organization structure...
              </p>
            ) : null}
            {error ? (
              <div role="alert">
                <p className="core-inline-notice">{error}</p>
                <Button size="small" variant="text" onClick={refreshOrganizationStructure}>
                  Retry
                </Button>
              </div>
            ) : null}
            {organizations.map((company) => {
              const companyKey = expansionKey('Organization', company.id);
              const isCompanyExpanded = expandedNodeIds.has(companyKey) || Boolean(searchTerm);

              const companyEntities = (company.children ?? []).filter((entity) => {
                const matchesNode = (node) =>
                  node.name?.toLowerCase().includes(searchTerm) ||
                  (node.children ?? []).some(matchesNode);

                return !searchTerm || matchesNode(entity);
              });

              if (searchTerm && !companyEntities.length) return null;

              return (
                <div className="core-organization-group" key={company.id}>
                  {/* Company row */}
                  <div className="core-tree-root">
                    <button
                      type="button"
                      className="core-tree-toggle"
                      aria-label={`${isCompanyExpanded ? 'Collapse' : 'Expand'} ${company.name}`}
                      onClick={() => toggleExpandedNode(companyKey)}
                    >
                      <span
                        className={`core-entity-chevron core-entity-chevron--${
                          isCompanyExpanded ? 'down' : 'right'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      className={`core-tree-item ${
                        displayedOrganizationId === company.id &&
                        selectedId === null &&
                        !activeDraft
                          ? 'is-selected'
                          : ''
                      }`}
                      aria-pressed={
                        displayedOrganizationId === company.id &&
                        selectedId === null &&
                        !activeDraft
                      }
                      onClick={() => requestSelection(null, company.id)}
                    >
                      <span className="core-tree-root__icon" aria-hidden="true">
                        {company.name?.charAt(0).toUpperCase()}
                      </span>
                      <strong>{company.name}</strong>
                    </button>
                  </div>

                  {/* Entities belonging to this company */}
                  {isCompanyExpanded && (
                    <div className="core-tree-nested">
                      {companyEntities.map((entity) => renderEntity(entity, company.id))}
                    </div>
                  )}

                  {displayedOrganizationId === company.id &&
                    activeDraft?.kind === 'entity' &&
                    !activeDraft.nodeId && (
                      <div className="core-tree-group">
                        {renderDraftRow('entity', 'entity:new')}
                      </div>
                    )}
                </div>
              );
            })}

            {!loading && !error && !organizations.length && (
              <p className="core-empty-message">No companies available.</p>
            )}
            {!loading &&
              !error &&
              searchTerm &&
              organizations.length > 0 &&
              !filteredUnits.length && <p className="core-empty-message">No matching units.</p>}
          </div>
          <div className="core-legend" aria-label="Structure types">
            <span>
              <i className="core-legend__entity" />
              Entity
            </span>
            <span>
              <i className="core-legend__subentity" />
              Sub-entity
            </span>
            <span>
              <i className="core-legend__cell" />
              Cell
            </span>
          </div>
        </StickySidebar>

        <div className="core-entity-workspace">
          <nav className="core-entity-breadcrumb" aria-label="Entity path">
            <span>{organizationName}</span>
            {displayPath.map((node) => (
              <span key={node.id}>
                <i aria-hidden="true">›</i>
                {node.id === 'draft' ? `New ${node.kind.toLowerCase()}` : node.name}
              </span>
            ))}
          </nav>
          {notice ? (
            <p className="core-inline-notice" role="status">
              {notice}
            </p>
          ) : null}
          {selectedId === 'fleet-control' && !activeDraft ? (
            <div className="core-entity-success-banner" role="status">
              <span className="core-entity-success-banner__check" aria-hidden="true">
                ✓
              </span>
              <p>
                <strong>Sample structure ready.</strong> Baner includes 1 sub-entity and 1 cell in
                this preview.
              </p>
              <Button
                size="small"
                variant="secondary"
                onClick={() => requestAddCell(findPath(units, 'operations').slice(-1)[0])}
              >
                ＋ Add another cell
              </Button>
              <Button
                size="small"
                variant="text"
                onClick={() => requestAddSubEntity(findPath(units, 'baner').slice(-1)[0])}
              >
                Add sub-entity
              </Button>
            </div>
          ) : null}

          {!displayPath.length && selectedOrganization && !activeDraft ? (
            <section
              className="core-organization-entities"
              aria-label={`Entities in ${organizationName}`}
            >
              <header className="core-organization-entities__header">
                <div>
                  <h2>Entities</h2>
                  <p>Select an entity to view its structure, or add a new entity.</p>
                </div>
                <span>
                  {selectedOrganization.children?.length ?? 0}{' '}
                  {selectedOrganization.children?.length === 1 ? 'entity' : 'entities'}
                </span>
              </header>
              {selectedOrganization.children?.length ? (
                <div className="core-organization-entities__list">
                  {selectedOrganization.children.map((entity) => {
                    const subEntities = (entity.children ?? []).filter(
                      (child) => child.kind === 'Sub-entity',
                    );
                    const cells = countKind(subEntities, 'Cell');
                    return (
                      <button
                        type="button"
                        className="core-organization-entities__item"
                        key={entity.id}
                        aria-label={`View ${entity.name}`}
                        onClick={() => requestSelection(entity.id, selectedOrganization.id)}
                      >
                        <span className="core-structure-card__icon" aria-hidden="true">
                          <StructureIcon kind="Entity" />
                        </span>
                        <span className="core-organization-entities__item-content">
                          <strong>{entity.name}</strong>
                          <small>
                            {subEntities.length}{' '}
                            {subEntities.length === 1 ? 'sub-entity' : 'sub-entities'}
                            {' · '}
                            {cells} {cells === 1 ? 'cell' : 'cells'}
                          </small>
                        </span>
                        <span aria-hidden="true">›</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="core-organization-entities__empty">
                  No entities yet. Use Add entity to create the first one.
                </p>
              )}
            </section>
          ) : null}
          <div className={displayPath.length ? 'core-entity-timeline' : undefined}>
            {displayPath.map((treeNode, index) => {
              const node =
                treeNode.id === expandedCardId && unitDetails.record
                  ? { ...treeNode, ...unitDetails.record }
                  : treeNode;
              const isEditing = Boolean(activeDraft && node.id === (activeDraft.nodeId ?? 'draft'));
              const isExpanded = expandedCardId === node.id;
              const nodePath = node.id === 'draft' ? displayPath : findPath(units, node.id);
              const editParent = nodePath[nodePath.length - 2];
              return (
                <section
                  className={`core-entity-step${isEditing ? ' core-entity-step--editing' : ''}`}
                  key={node.id}
                >
                  <span
                    className={`core-entity-step__number${isEditing ? ' is-current' : ' is-complete'}`}
                    aria-hidden="true"
                  >
                    {isEditing ? index + 1 : '✓'}
                  </span>
                  <article
                    className={`core-structure-card${isEditing ? ' core-structure-card--editing' : ''}${pendingAction && isEditing ? ' core-structure-card--warning' : ''}`}
                  >
                    <header className="core-structure-card__header">
                      <span
                        className={`core-structure-card__icon core-structure-card__icon--${formByKind[node.kind]}`}
                      >
                        <StructureIcon kind={node.kind} />
                      </span>
                      <div className="core-structure-card__heading">
                        <span className="core-structure-card__type">{node.kind}</span>
                        <h2>
                          {isEditing
                            ? `${activeDraft.nodeId ? 'Edit' : 'Add'} ${node.kind.toLowerCase()}`
                            : node.name}
                        </h2>
                        <p>
                          {isEditing
                            ? `Under ${activeDraft.kind === 'entity' ? (isNewEntity ? organizationName : activeDraft.organizationName) : parentLabel}`
                            : getNodeSummary(node)}
                        </p>
                      </div>
                      {isEditing ? (
                        <>
                          <StatusChip variant="info">Editing</StatusChip>
                          <Button
                            size="small"
                            variant="text"
                            className="core-entity-disclosure-button"
                            onClick={cancelDraft}
                          >
                            Collapse
                            <span
                              className="core-entity-chevron core-entity-chevron--up"
                              aria-hidden="true"
                            />
                          </Button>
                        </>
                      ) : (
                        <>
                          <StatusChip
                            variant={
                              typeof node.active !== 'boolean'
                                ? 'info'
                                : node.active === false || node.deactivated
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {getStatus(node, isExpanded && unitDetails.loading)}
                          </StatusChip>
                          <div className="core-structure-card__header-actions">
                            {isExpanded ? (
                              <>
                                {node.kind === 'Sub-entity' ? (
                                  <Button
                                    size="small"
                                    variant="text"
                                    onClick={() =>
                                      setNotice('History is not available in this preview.')
                                    }
                                  >
                                    History
                                  </Button>
                                ) : null}
                                <Button
                                  size="small"
                                  variant="secondary"
                                  disabled={
                                    unitDetails.loading ||
                                    Boolean(unitDetails.error) ||
                                    !unitDetails.record ||
                                    hasUnverifiedAssets
                                  }
                                  onClick={() =>
                                    requestOpenDraft(formByKind[node.kind], editParent, node)
                                  }
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="small"
                                  variant="text"
                                  className="core-entity-disclosure-button"
                                  onClick={() => toggleCard(node)}
                                >
                                  Collapse
                                  <span
                                    className="core-entity-chevron core-entity-chevron--up"
                                    aria-hidden="true"
                                  />
                                </Button>
                              </>
                            ) : (
                              <Button
                                size="small"
                                variant="text"
                                className="core-entity-disclosure-button"
                                onClick={() => toggleCard(node)}
                              >
                                Expand
                                <span
                                  className="core-entity-chevron core-entity-chevron--down"
                                  aria-hidden="true"
                                />
                              </Button>
                            )}
                          </div>
                        </>
                      )}
                    </header>

                    {isEditing ? (
                      <motion.form
                        onSubmit={handleSubmit((values) => saveDraft(values))}
                        noValidate
                        aria-busy={isSavingEntity}
                        variants={variants.fade}
                        initial={reduced ? false : 'hidden'}
                        animate="visible"
                        transition={motionTransition(durations.content, reduced)}
                      >
                        <fieldset
                          disabled={isSavingEntity}
                          style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
                        >
                          {pendingAction ? (
                            <div className="core-entity-guard" role="alert">
                              <span className="core-entity-guard__icon" aria-hidden="true">
                                !
                              </span>
                              <div>
                                <strong>Save or discard your changes to {node.name} first.</strong>
                                <p>
                                  Only one card can be open at a time. {pendingTarget} will open
                                  after this.
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="text"
                                onClick={() => runPendingAction(pendingAction)}
                              >
                                Discard changes
                              </Button>
                              <Button
                                type="button"
                                size="small"
                                onClick={handleSubmit((values) => saveDraft(values, 'pending'))}
                              >
                                Save and continue
                              </Button>
                            </div>
                          ) : null}
                          {activeDraft.kind === 'entity' ? (
                            <EntityForm
                              organizationName={
                                isNewEntity ? organizationName : activeDraft.organizationName
                              }
                              register={register}
                              control={control}
                              errors={errors}
                              sameAddress={sameAddress}
                              onSameAddressChange={handleSameAddressChange}
                              useOrganizationBranding={useOrganizationBranding}
                              isNew={!activeDraft.nodeId}
                              organizationAddress={draftOrganization?.address}
                              hasOrganizationAddress={hasOrganizationAddress}
                            />
                          ) : (
                            <StructureChildForm
                              label={kindByForm[formKind]}
                              register={register}
                              control={control}
                              errors={errors}
                              parentLabel={
                                activeDraft.kind === 'cell' &&
                                activeDraft.node?.subEntityId === null
                                  ? 'Not assigned (from API)'
                                  : parentLabel
                              }
                            />
                          )}
                          <footer className="core-structure-card__footer">
                            {activeDraft.kind !== 'cell' ? (
                              <p>
                                {activeDraft.kind === 'entity'
                                  ? 'Sub-entities and cells unlock after you save.'
                                  : 'Cells unlock after you save.'}
                              </p>
                            ) : null}
                            <div className="core-button-row">
                              <Button type="button" variant="secondary" onClick={cancelDraft}>
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={handleSubmit((values) =>
                                  saveDraft(
                                    values,
                                    activeDraft.kind === 'cell' ? 'another' : 'child',
                                  ),
                                )}
                              >
                                {activeDraft.kind === 'cell'
                                  ? 'Save and add another'
                                  : `Save and add ${activeDraft.kind === 'entity' ? 'sub-entity' : 'cell'}`}
                              </Button>
                              <Button
                                type="button"
                                onClick={handleSubmit((values) => saveDraft(values))}
                              >
                                Save {kindByForm[activeDraft.kind].toLowerCase()}
                              </Button>
                            </div>
                          </footer>
                        </fieldset>
                      </motion.form>
                    ) : null}
                    <AnimatePresence initial={false}>
                      {!isEditing && isExpanded ? renderDetails(node, nodePath) : null}
                    </AnimatePresence>
                  </article>
                </section>
              );
            })}
            {activeDraft && !activeDraft.nodeId && activeDraft.kind === 'entity' ? (
              <>
                <LockedStep
                  number={2}
                  kind="Sub-entity"
                  message="Save the entity to add sub-entities."
                />
                <LockedStep number={3} kind="Cell" message="Add a sub-entity to add cells." />
              </>
            ) : null}
            {activeDraft && !activeDraft.nodeId && activeDraft.kind === 'subEntity' ? (
              <LockedStep number={3} kind="Cell" message="Save the sub-entity to add cells." />
            ) : null}
            {!displayPath.length && !selectedOrganization && !loading && !error ? (
              <p className="core-empty-message">Select an organization to view its entities.</p>
            ) : null}
          </div>
        </div>
      </div>
      <ConfirmationDialog
        open={Boolean(deletingUnit)}
        title={`Delete ${deletingUnit?.node.name ?? 'entity'}?`}
        description={
          deletingUnit ? (
            <>
              {getDeleteDescription(deletingUnit.node)}
              {deleteError ? (
                <span className="core-inline-notice" role="alert">
                  {' '}
                  {deleteError}
                </span>
              ) : null}
            </>
          ) : (
            ''
          )
        }
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={confirmDeleteUnit}
        onCancel={() => {
          setDeletingUnit(null);
          setDeleteError('');
        }}
        busy={isSavingEntity}
      />
    </section>
  );
}

function LockedStep({ number, kind, message }) {
  return (
    <section className="core-entity-step core-entity-step--locked">
      <span className="core-entity-step__number" aria-hidden="true">
        {number}
      </span>
      <div className="core-structure-card core-structure-card--locked">
        <span
          className={`core-structure-card__icon core-structure-card__icon--${formByKind[kind]}`}
        >
          <StructureIcon kind={kind} />
        </span>
        <strong>{kind}</strong>
        <span>{message}</span>
        <span className="core-structure-card__lock" aria-label="Locked">
          ⌑
        </span>
      </div>
    </section>
  );
}
