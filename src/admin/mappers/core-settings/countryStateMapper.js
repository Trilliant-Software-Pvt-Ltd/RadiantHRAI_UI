export function mapCountries(data) {
  if (!Array.isArray(data)) {
    throw new Error('Invalid country list response.');
  }

  const ids = new Set();

  return data.map((record) => {
    if (
      !record ||
      typeof record.RDHR0000XID_Encrypted !== 'string' ||
      !record.RDHR0000XID_Encrypted.trim() ||
      ids.has(record.RDHR0000XID_Encrypted) ||
      typeof record.RDHR0000XName !== 'string' ||
      !record.RDHR0000XName.trim()
    ) {
      throw new Error('Invalid country list response.');
    }

    ids.add(record.RDHR0000XID_Encrypted);

    return {
      id: record.RDHR0000XID_Encrypted,
      name: record.RDHR0000XName,
      code: record.ShortName ?? '',
      currency: record.CurrencyName ?? '',
      currencySymbol: record.CurrencyNotation ?? '',
      nationality: record.Nationality ?? '',
      isDefault: record.IsDefault === true,
      timeZone: record.TimeZone ?? '',
      isDeactivated: record.IsDeactivated === true,
    };
  });
}

//get by id
export function mapCountryDetails(record) {
  if (
    !record ||
    typeof record.RDHR0000XID_Encrypted !== 'string' ||
    !record.RDHR0000XID_Encrypted.trim() ||
    typeof record.RDHR0000XName !== 'string' ||
    !record.RDHR0000XName.trim()
  ) {
    throw new Error('Invalid country details response.');
  }

  return {
    id: record.RDHR0000XID_Encrypted,
    name: record.RDHR0000XName,
    code: record.ShortName ?? '',
    currency: record.CurrencyName ?? '',
    currencySymbol: record.CurrencyNotation ?? '',
    nationality: record.Nationality ?? '',
    isDefault: record.IsDefault === true,
    timeZone: record.TimeZone ?? '',
    isDeactivated: record.IsDeactivated === true,
    createdByUser: record.CreatedByUser ?? '',
    sourceId: record.SourceID ?? '',
  };
}

// Create / Update country
export function mapSaveCountryRequest(country, encryptedId = '') {
  return {
    RDHR0000XID_Encrypted: encryptedId,
    IsDeactivated: country.isDeactivated ?? false,
    CreatedByUser: country.createdByUser ?? '',
    SourceID: country.sourceId ?? '',
    RDHR0000XName: country.name?.trim() ?? '',
    CurrencyName: country.currency?.trim() ?? '',
    ShortName: country.code?.trim() ?? '',
    CurrencyNotation: country.currencySymbol?.trim() ?? '',
    Nationality: country.nationality?.trim() ?? '',
    IsDefault: country.isDefault ?? false,
    TimeZone: country.timeZone?.trim() ?? '',
  };
}

//state list
export function mapStates(data) {
  if (!Array.isArray(data)) {
    throw new Error('Invalid state list response.');
  }

  const ids = new Set();

  return data.map((state) => {
    if (
      !state ||
      typeof state.RDHR0000CCXXIID_Encrypted !== 'string' ||
      !state.RDHR0000CCXXIID_Encrypted.trim() ||
      ids.has(state.RDHR0000CCXXIID_Encrypted) ||
      typeof state.StateName !== 'string' ||
      !state.StateName.trim()
    ) {
      throw new Error('Invalid state list response.');
    }

    ids.add(state.RDHR0000CCXXIID_Encrypted);

    return {
      id: state.RDHR0000CCXXIID_Encrypted,
      name: state.StateName,
      code: state.StateCode ?? '',
      isDefault: state.IsDefault === true,
      professionalTax: state.PTApplicable === true,
      lwf: state.LWFApplicable === true,
      gst: state.GSTCode ?? '',
      isDeactivated: state.IsDeactivated === true,
    };
  });
}

// Get State by ID
export function mapStateDetails(record) {
  if (
    !record ||
    typeof record.RDHR0000CCXXIID_Encrypted !== 'string' ||
    !record.RDHR0000CCXXIID_Encrypted.trim() ||
    typeof record.StateName !== 'string' ||
    !record.StateName.trim()
  ) {
    throw new Error('Invalid state details response.');
  }

  return {
    id: record.RDHR0000CCXXIID_Encrypted,
    name: record.StateName,
    code: record.StateCode ?? '',
    isDefault: record.IsDefault === true,

    // Match the dropdown value type
    countryId: String(record.RDHR0000XId ?? ''),

    professionalTax: record.PTApplicable === true,
    lwf: record.LWFApplicable === true,
    gst: record.GSTCode ?? '',
    isDeactivated: record.IsDeactivated === true,
    createdByUser: record.CreatedByUser ?? '',
    sourceId: record.SourceID ?? '',
  };
}



// Country dropdown
export function mapCountryOptions(data) {
  if (!Array.isArray(data)) {
    throw new Error('Invalid country list response.');
  }

  return data.map((record) => {
    const countryId = Number(record?.RDHR0000XID);

    if (
      !record ||
      !Number.isFinite(countryId) ||
      countryId <= 0 ||
      typeof record.RDHR0000XName !== 'string' ||
      !record.RDHR0000XName.trim()
    ) {
      throw new Error('Invalid country list response.');
    }

    return {
      id: String(countryId),
      name: record.RDHR0000XName.trim(),
    };
  });
}


// Save / Update State
export function mapSaveStateRequest(state, encryptedId = '') {
  const countryId = Number(state.countryId);

  if (!Number.isFinite(countryId) || countryId <= 0) {
    throw new Error('Please select a valid country.');
  }

  return {
    RDHR0000CCXXIID_Encrypted: encryptedId,
    IsDeactivated: state.isDeactivated ?? false,
    CreatedByUser: state.createdByUser ?? '',
    SourceID: state.sourceId ?? '',
    StateName: state.name?.trim() ?? '',
    StateCode: state.code?.trim() ?? '',
    IsDefault: state.isDefault ?? false,
    RDHR0000XId: countryId,
    PTApplicable: state.professionalTax ?? false,
    LWFApplicable: state.lwf ?? false,
    GSTCode: state.gst?.trim() ?? '',
  };
}