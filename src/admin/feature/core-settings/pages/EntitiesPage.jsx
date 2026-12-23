import { useMemo, useState, useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { AnimatePresence, motion } from 'framer-motion';
import {
  durations,
  motionTransition,
  PresenceSurface,
  useAppReducedMotion,
  variants,
} from '@/shared/components/animations';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput } from '@/shared/components/forms/TextInput';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Select } from '@/shared/components/forms/Select';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import {
  operatingStates,
  // organizationUnits,
} from '@/admin/feature/core-settings/data/coreSettingsData';
import { entitySchema, structureChildSchema } from '@/admin/validations/core-settings/schemas';

import { useOrganizationStructure } from '../hooks/useOrganizationStructure';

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

function findPath(nodes, nodeId, parents = []) {
  for (const node of nodes) {
    const path = [...parents, node];
    if (node.id === nodeId) return path;
    const nestedPath = findPath(node.children ?? [], nodeId, path);
    if (nestedPath.length) return nestedPath;
  }

  return [];
}

function updateNode(nodes, nodeId, update) {
  return nodes.map((node) => {
    if (node.id === nodeId) return update(node);
    if (!node.children?.length) return node;
    return { ...node, children: updateNode(node.children, nodeId, update) };
  });
}

function appendChild(nodes, parentId, child) {
  return nodes.map((node) => {
    if (node.id === parentId) {
      return { ...node, children: [...(node.children ?? []), child] };
    }
    if (!node.children?.length) return node;
    return { ...node, children: appendChild(node.children, parentId, child) };
  });
}

function getDefaults(kind, node, parent) {
  if (kind === 'entity') {
    return {
      name: node?.name ?? 'Baner',
      code: node?.code ?? 'NWL-BNR',
      sameAddress: node?.address === 'Same as Northwind Logistics',
      address: node?.address ?? 'Level 5, Baner Business Bay, Baner Road',
      pinCode: node?.pinCode ?? '411045',
      city: node?.city ?? 'Pune',
      state: node?.stateCode ?? 'MH',
      phone: node?.phone ?? '+91 98220 41567',
      email: node?.email ?? 'baner@northwindlogistics.in',
      useOrganizationBranding: node?.useOrganizationBranding ?? true,
      website: node?.website ?? '',
    };
  }

  const isCell = kind === 'cell';
  return {
    name: node?.name ?? (isCell ? 'Fleet Control' : 'Operations'),
    code: node?.code ?? (isCell ? 'OPS-FLTCT' : 'BNR-OPS'),
    head: node?.head ?? (isCell ? 'Sameer Joshi' : ''),
    active: node?.active ?? true,
    parentId: parent?.id ?? '',
  };
}

function getNodeSummary(node) {
  if (node.kind === 'Entity') {
    const location = [node.city, node.state].filter(Boolean).join(', ');
    return [node.code, location || node.address].filter(Boolean).join(' · ');
  }
  if (node.kind === 'Sub-entity') {
    const cellCount = (node.children ?? []).filter((child) => child.kind === 'Cell').length;
    const head = node.head ? `Head: ${node.head}` : 'Head not assigned';
    return [node.code, head, `${cellCount} ${cellCount === 1 ? 'cell' : 'cells'}`]
      .filter(Boolean)
      .join(' · ');
  }
  return [node.code, node.head ? `Head: ${node.head}` : 'Head not assigned']
    .filter(Boolean)
    .join(' · ');
}



export default function EntitiesPage() {
  const { showToast } = useToast();
  
  // 1. Call custom hook here
  const {
    organizationUnits: apiOrganizationUnits,
    loading,
    error,
    refreshOrganizationStructure,
  } = useOrganizationStructure();

  const [organizations, setOrganizations] = useState([]);

const [units, setUnits] = useState([]);

const [selectedOrganizationId, setSelectedOrganizationId] = useState(null);

const [selectedId, setSelectedId] = useState(null);

const [expandedNodeIds, setExpandedNodeIds] = useState(
  () => new Set()
);
const selectedOrganization =
  organizations.find(
    (company) => company.id === selectedOrganizationId
  ) ?? null;

const organizationName =
  selectedOrganization?.name ?? "Select company";

  useEffect(() => {
  if (!apiOrganizationUnits?.length) {
    setOrganizations([]);
    setUnits([]);
    setSelectedOrganizationId(null);
    setSelectedId(null);
    setExpandedNodeIds(new Set());
    return;
  }

  // Store all companies
  setOrganizations(apiOrganizationUnits);

  // Select the first company by default
  setSelectedOrganizationId(apiOrganizationUnits[0].id);

  // Keep all entities available for existing search/path functions
  const allEntities = apiOrganizationUnits.flatMap(
    (company) => company.children ?? []
  );

  setUnits(allEntities);

  setSelectedId(allEntities[0]?.id ?? null);

  // Expand all company and entity nodes
  setExpandedNodeIds(
    new Set(
      apiOrganizationUnits.flatMap((company) => [
        String(company.id),
        ...(company.children ?? []).map((entity) => String(entity.id)),
      ])
    )
  );
}, [apiOrganizationUnits]);

  const [expandedCardId, setExpandedCardId] = useState(null);
  const [search, setSearch] = useState('');
  const [activeDraft, setActiveDraft] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [nextPreviewId, setNextPreviewId] = useState(1);
  const reduced = useAppReducedMotion();
  const formKind = activeDraft?.kind ?? 'entity';
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(formKind === 'entity' ? entitySchema : structureChildSchema),
    defaultValues: getDefaults('entity'),
  });
  const formValues = useWatch({ control });
  const sameAddress = useWatch({ control, name: 'sameAddress' });
  const useOrganizationBranding = useWatch({ control, name: 'useOrganizationBranding' });
  const searchTerm = search.trim().toLowerCase();
  const selectedPath = useMemo(() => findPath(units, selectedId), [units, selectedId]);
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

  const openDraft = (kind, parent, node) => {
    reset(getDefaults(kind, node, parent));
    setActiveDraft({
  kind,
  parentId: parent?.id ?? null,
  nodeId: node?.id ?? null,
  organizationId: selectedOrganizationId,
  node
});
    setPendingAction(null);
    setNotice('');
    if (node) setSelectedId(node.id);
    else if (parent) setSelectedId(parent.id);
    else setSelectedId('draft');

    if (parent) {
      const parentPath = findPath(units, parent.id);
      setExpandedNodeIds(
        (current) => new Set([...current, parent.id, ...parentPath.map((item) => item.id)]),
      );
    }
  };

  const runPendingAction = (action) => {
    if (!action) return;
    if (action.type === 'select') {
      setSelectedId(action.id);
      setExpandedCardId(null);
    } else if (action.type === 'expand') {
      setSelectedId(action.id);
      setExpandedCardId(action.id);
    } else if (action.type === 'close') {
      setExpandedCardId(null);
    } else if (action.type === 'newDraft') {
      const parentPath = action.parentId ? findPath(units, action.parentId) : [];
      const targetPath = action.nodeId ? findPath(units, action.nodeId) : [];
      const targetNode = targetPath[targetPath.length - 1] ?? null;
      openDraft(action.kind, parentPath[parentPath.length - 1], targetNode);
      return;
    }
    setActiveDraft(null);
    setPendingAction(null);
  };

  const requestSelection = (id) => {
    if (activeDraft && isDirty) {
      setPendingAction({ type: 'select', id });
      return;
    }
    setActiveDraft(null);
    setPendingAction(null);
    setSelectedId(id);
    setExpandedCardId(null);
  };

  const requestOpenDraft = (kind, parent, node) => {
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

  const toggleExpandedNode = (id) => {
    setExpandedNodeIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleCard = (node) => {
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
    if (isDirty) {
      setPendingAction({ type: 'close' });
      return;
    }
    setActiveDraft(null);
    setPendingAction(null);
  };

  const saveDraft = (values, continuation = 'close') => {
    if (!activeDraft) return;
    const originalNode = activeDraft.node;
    const savedNode = {
      ...(originalNode ?? {}),
      id: originalNode?.id ?? `${activeDraft.kind}-preview-${nextPreviewId}`,
      kind: kindByForm[activeDraft.kind],
      name: values.name.trim(),
      code: values.code.trim(),
      ...(activeDraft.kind === 'entity'
        ? {
            address: values.sameAddress ? 'Same as Northwind Logistics' : values.address,
            pinCode: values.pinCode,
            city: values.city,
            state: operatingStates.find((state) => state.shortCode === values.state)?.name,
            stateCode: values.state,
            phone: values.phone,
            email: values.email,
            useOrganizationBranding: values.useOrganizationBranding,
            website: values.website,
            children: originalNode?.children ?? [],
          }
        : {
            head: values.head,
            active: values.active,
            children: originalNode?.children ?? [],
          }),
    };

    if (originalNode) {
  setUnits((current) =>
    updateNode(current, originalNode.id, () => savedNode)
  );

  setOrganizations((current) =>
    updateNode(current, originalNode.id, () => savedNode)
  );

} else if (activeDraft.kind === "entity") {

  // Add entity under selected company
  setOrganizations((current) =>
    current.map((company) =>
      company.id === activeDraft.organizationId
        ? {
            ...company,
            children: [...(company.children ?? []), savedNode],
          }
        : company
    )
  );

  setUnits((current) => [...current, savedNode]);

} else {
  setUnits((current) =>
    updateNode(current, activeDraft.parentId, (parent) => ({
      ...parent,
      children: [...(parent.children ?? []), savedNode],
    }))
  );

  setOrganizations((current) =>
    current.map((company) => ({
      ...company,
      children: updateNode(
        company.children ?? [],
        activeDraft.parentId,
        (parent) => ({
          ...parent,
          children: [...(parent.children ?? []), savedNode],
        })
      ),
    }))
  );
}
    if (!originalNode) setNextPreviewId((current) => current + 1);
    showToast({
      type: 'information',
      title: `${kindByForm[activeDraft.kind]} preview ${originalNode ? 'updated' : 'added'}`,
      description: 'Changes are temporary and are not saved to the server.',
    });

    const action = pendingAction;
    setActiveDraft(null);
    setPendingAction(null);

    if (continuation === 'pending') {
      runPendingAction(action);
    } else if (continuation === 'child') {
      setSelectedId(savedNode.id);
      openDraft(activeDraft.kind === 'entity' ? 'subEntity' : 'cell', savedNode, null);
    } else if (continuation === 'another' && activeDraft.kind === 'cell') {
      openDraft('cell', draftParentPath[draftParentPath.length - 1], null);
    } else {
      setSelectedId(savedNode.id);
      setExpandedCardId(savedNode.id);
      if (activeDraft.kind === 'entity' && !activeDraft.parentId) {
        setExpandedNodeIds((current) => new Set([...current, savedNode.id]));
      }
    }
  };

  const requestAddEntity = () => {
  if (!selectedOrganizationId) {
    setNotice("Please select a company first.");
    return;
  }

  requestOpenDraft("entity", null, null);
};
  const requestAddSubEntity = (entity) => requestOpenDraft('subEntity', entity, null);
  const requestAddCell = (subEntity) => requestOpenDraft('cell', subEntity, null);

  const renderDraftRow = (kind, id) => (
    <button
      className="core-tree-item core-tree-item--new"
      type="button"
      key={id}
      onClick={() =>
        requestOpenDraft(
          kind,
          kind === 'entity' ? null : findPath(units, id.split(':')[1]).slice(-1)[0],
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

  const renderSubEntity = (subEntity) => {
    const isExpanded = expandedNodeIds.has(subEntity.id) || Boolean(searchTerm);
    const matches = !searchTerm || subEntity.name.toLowerCase().includes(searchTerm);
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
              onClick={() => toggleExpandedNode(subEntity.id)}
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
            onClick={() => requestSelection(subEntity.id)}
          >
            <span className="core-tree-item__icon" aria-hidden="true">
              <StructureIcon kind="Sub-entity" />
            </span>
            <span>{subEntity.name}</span>
            {subEntity.children?.length ? <small>{subEntity.children.length}</small> : null}
          </button>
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
                <button
                  className={`core-tree-item core-tree-item--cell${selectedId === cell.id ? ' is-selected' : ''}`}
                  key={cell.id}
                  type="button"
                  aria-label={cell.name}
                  aria-pressed={selectedId === cell.id}
                  onClick={() => requestSelection(cell.id)}
                >
                  <span className="core-tree-item__icon" aria-hidden="true">
                    <StructureIcon kind="Cell" />
                  </span>
                  <span>{cell.name}</span>
                </button>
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

  const renderEntity = (entity) => {
    const isExpanded = expandedNodeIds.has(entity.id) || Boolean(searchTerm);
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
        <div className="core-tree-row">
          <button
            className="core-tree-toggle"
            type="button"
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${entity.name}`}
            aria-expanded={isExpanded}
            onClick={() => toggleExpandedNode(entity.id)}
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
            onClick={() => requestSelection(entity.id)}
          >
            <span className="core-tree-item__icon" aria-hidden="true">
              <StructureIcon kind="Entity" />
            </span>
            <span>{entity.name}</span>
            {entity.children?.length ? <small>{entity.children.length}</small> : null}
          </button>
        </div>
        <AnimatePresence initial={false}>
          {isExpanded ? (
            <PresenceSurface
              className="core-tree-nested"
              variant="collapse"
              duration={durations.collapse}
              style={{ overflow: 'hidden' }}
            >
              {visibleChildren.map(renderSubEntity)}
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
      : ['Northwind Logistics', parentNode?.name].filter(Boolean).join(' › ');
  const pendingTarget = pendingAction?.id
    ? findPath(units, pendingAction.id).slice(-1)[0]?.name
    : pendingAction?.type === 'newDraft'
      ? `a new ${kindByForm[pendingAction.kind].toLowerCase()}`
      : 'the current screen';

  const renderDetails = (node, path) => {
    const parent = path[path.length - 2];
    const entity = path.find((item) => item.kind === 'Entity');
    let details;
    if (node.kind === 'Entity') {
      details = [
        ['Entity code', node.code || '—'],
        ['Organization', 'Northwind Logistics'],
        ['Address', node.address || 'Not available in preview'],
        ['Phone', node.phone || 'Not available in preview'],
        ['Email', node.email || 'Not available in preview'],
        ['Employees', 'Not available in preview'],
      ];
    } else if (node.kind === 'Sub-entity') {
      const cells = (node.children ?? []).filter((item) => item.kind === 'Cell');
      details = [
        ['Sub-entity code', node.code || '—'],
        ['Entity', parent?.name || '—'],
        ['Head', node.head || 'Not assigned'],
        ['Employees', '0'],
        [
          'Cells',
          cells.length ? `${cells.length} · ${cells.map((item) => item.name).join(', ')}` : '0',
        ],
        ['Created', 'Preview sample data'],
      ];
    } else {
      details = [
        ['Cell code', node.code || '—'],
        ['Sub-entity', parent?.name || '—'],
        ['Cell head', node.head || 'Not assigned'],
        ['Status', node.active === false ? 'Inactive' : 'Active'],
      ];
    }

    return (
      <PresenceSurface
        className="core-structure-card__details"
        variant="collapse"
        duration={durations.collapse}
        style={{ overflow: 'hidden' }}
      >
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

  const renderEntityForm = () => (
    <>
      <div className="core-structure-card__form">
        <p className="core-structure-section-title">Entity details</p>
        <div className="core-entity-form-grid">
          <TextInput
            label="Organization"
            value="Northwind Logistics"
            disabled
            hint="Locked because you are adding from this organization."
          />
          <span aria-hidden="true" />
          <TextInput
            {...register('name')}
            label="Entity name"
            required
            error={errors.name?.message}
          />
          <TextInput
            {...register('code')}
            label="Entity code"
            required
            hint="Suggested from the name. Editable."
            error={errors.code?.message}
          />
        </div>
        <p className="core-structure-section-title">Address</p>
        <Checkbox {...register('sameAddress')} label="Same address as organization" />
        {!sameAddress ? (
          <div className="core-entity-form-grid core-entity-form-grid--address">
            <TextInput
              {...register('address')}
              label="Address line 1"
              required
              error={errors.address?.message}
            />
            <TextInput
              {...register('pinCode')}
              label="PIN code"
              required
              inputMode="numeric"
              error={errors.pinCode?.message}
            />
            <TextInput {...register('city')} label="City" required error={errors.city?.message} />
            <Controller
              name="state"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="State"
                  required
                  options={operatingStates.map((state) => ({
                    value: state.shortCode,
                    label: state.name,
                  }))}
                  error={errors.state?.message}
                />
              )}
            />
          </div>
        ) : null}
        <p className="core-structure-section-title">Contact</p>
        <div className="core-entity-form-grid">
          <TextInput
            {...register('phone')}
            label="Phone number"
            required
            type="tel"
            error={errors.phone?.message}
          />
          <TextInput
            {...register('email')}
            label="Email"
            required
            type="email"
            error={errors.email?.message}
          />
        </div>
        <p className="core-structure-section-title">Branding</p>
        <Checkbox
          {...register('useOrganizationBranding')}
          label="Use organization logo and website"
        />
        <p className="core-field-hint">
          Untick to upload a separate logo and add a website for this entity.
        </p>
        {!useOrganizationBranding ? (
          <div className="core-entity-form-grid">
            <TextInput
              label="Logo"
              type="file"
              accept="image/png,image/jpeg"
              disabled
              hint="Logo upload is unavailable in this preview."
            />
            <TextInput {...register('website')} label="Website" type="url" placeholder="https://" />
          </div>
        ) : null}
      </div>
    </>
  );

  const renderChildForm = () => (
    <div className="core-structure-card__form">
      <div className="core-entity-form-grid">
        <TextInput
          {...register('name')}
          label={`${kindByForm[formKind]} name`}
          required
          error={errors.name?.message}
        />
        <TextInput
          {...register('code')}
          label={`${kindByForm[formKind]} code`}
          required
          hint="Suggested from the name. Editable."
          error={errors.code?.message}
        />
        <TextInput
          label={formKind === 'cell' ? 'Sub-entity' : 'Entity'}
          value={parentLabel}
          disabled
          hint={`Locked because you are adding from this ${formKind === 'cell' ? 'sub-entity' : 'entity'}.`}
        />
        <TextInput
          {...register('head')}
          label={formKind === 'cell' ? 'Cell head' : 'Head'}
          placeholder="Search employee"
          hint={`Optional. Receives approvals for this ${kindByForm[formKind].toLowerCase()}.`}
        />
      </div>
      <ToggleSwitch {...register('active')} label="Active" />
      {formKind === 'subEntity' ? (
        <p className="core-field-hint">Cells unlock after you save.</p>
      ) : null}
    </div>
  );


  return (
    <section className="core-page core-page--entity">
      <SetupProgress
        step={2}
        icon={<StructureIcon kind="Entity" />}
        previous={{ label: 'Organization profile', to: '/core-settings/company-profile' }}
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
        <aside className="core-panel core-entity-tree">
          <SearchInput
            className="core-search-field"
            label="Search units"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search units"
          />
          <div className="core-tree">
  {organizations.map((company) => {
    const isCompanyExpanded = expandedNodeIds.has(
      String(company.id)
    );

    const companyEntities = (company.children ?? []).filter((entity) => {
      const matchesNode = (node) =>
        node.name?.toLowerCase().includes(searchTerm) ||
        (node.children ?? []).some(matchesNode);

      return !searchTerm || matchesNode(entity);
    });

    return (
      <div className="core-organization-group" key={company.id}>
        {/* Company row */}
        <div className="core-tree-root">
          <button
            type="button"
            className="core-tree-toggle"
            aria-label={`${isCompanyExpanded ? "Collapse" : "Expand"} ${company.name}`}
            onClick={() => toggleExpandedNode(String(company.id))}
          >
            <span
              className={`core-entity-chevron core-entity-chevron--${
                isCompanyExpanded ? "down" : "right"
              }`}
            />
          </button>

          <button
            type="button"
            className={`core-tree-item ${
              selectedOrganizationId === company.id ? "is-selected" : ""
            }`}
            onClick={() => {
              setSelectedOrganizationId(company.id);
              setSelectedId(null);
              setActiveDraft(null);
              setExpandedCardId(null);
            }}
          >
            <span className="core-tree-root__icon">
              {company.name?.charAt(0).toUpperCase()}
            </span>
            <strong>{company.name}</strong>
          </button>
        </div>

        {/* Entities belonging to this company */}
        {isCompanyExpanded && (
          <div className="core-tree-nested">
            {companyEntities.map(renderEntity)}
          </div>
        )}

        {selectedOrganizationId === company.id &&
          activeDraft?.kind === "entity" &&
          !activeDraft.nodeId && (
            <div className="core-tree-group">
              {renderDraftRow("entity", "entity:new")}
            </div>
          )}
      </div>
    );
  })}

  {!organizations.length && (
    <p className="core-empty-message">
      No companies available.
    </p>
  )}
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
        </aside>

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

          <div className="core-entity-timeline">
            {displayPath.map((node, index) => {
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
                            ? `Under ${activeDraft.kind === 'entity' ? 'Northwind Logistics' : parentLabel}`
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
                          <StatusChip variant={node.active === false ? 'warning' : 'success'}>
                            {node.active === false ? 'Inactive' : 'Active'}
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
                        variants={variants.fade}
                        initial={reduced ? false : 'hidden'}
                        animate="visible"
                        transition={motionTransition(durations.content, reduced)}
                      >
                        {pendingAction ? (
                          <div className="core-entity-guard" role="alert">
                            <span className="core-entity-guard__icon" aria-hidden="true">
                              !
                            </span>
                            <div>
                              <strong>Save or discard your changes to {node.name} first.</strong>
                              <p>
                                Only one card can be open at a time. {pendingTarget} will open after
                                this.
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
                        {activeDraft.kind === 'entity' ? renderEntityForm() : renderChildForm()}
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
            {!displayPath.length ? (
              <p className="core-empty-message">
                Select an entity, sub-entity or cell to view its structure.
              </p>
            ) : null}
          </div>
        </div>
      </div>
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
