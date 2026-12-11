import coreSettingsClient from "../../../api/axiosClientModule";


//=============== CreatePayrollGroup =================

export const createPayrollGroup = async (payload) => {
  const response = await coreSettingsClient.post(
    "/PayrollGroup/CreatePayrollGroup",
    payload,
    { module: "payroll" }
  );

  return response.data;
};

//============= CreateFinancialYear ==================


export const createFinancialYear = async (payload) => {
  if (!payload) {
    throw new Error("Financial Year payload is required.");
  }
  const response = await coreSettingsClient.post(
    "/FinancialYear/CreateFinancialYear",
    payload,
    { module: "payroll" }
  );
  return response.data;
};


// Get Payroll Group Dropdown

export const getPayrollGroupDropdowns = async () => {
  try {
    console.log("Calling Payroll Group Dropdown API...");

    const response = await coreSettingsClient.post(
      "/Dropdown/GetDropdowns",
      {
        Names: ["Payrollgroup"],
      },
      {
        module: "payroll",
      }
    );

    console.log(
      "Payroll Group Dropdown Response:",
      response.data
    );

    return response.data?.Data?.Payrollgroup || [];
  } catch (error) {
    console.error(
      "Payroll Group Dropdown API Error:",
      error
    );

    throw error;
  }
};

// CREATE PAYROLL CYCLE
export const createPayrollCycle = async (payload) => {
  try {
    console.log("Creating Payroll Cycle...");
    console.log("Request Payload:", payload);

    const response = await coreSettingsClient.post(
      "/PayrollCycle/CreatePayrollCycle",
      payload,
      {
        module: "payroll",
      }
    );

    console.log(
      "Create Payroll Cycle Response:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "Create Payroll Cycle API Error:",
      error
    );

    throw error;
  }
};


//================= Create Payroll Head Part A ===============


export const updatePayrollHeadRatePartA = async (groupId, payload) => {
  if (!groupId) {
    throw new Error("Payroll Group ID is required.");
  }

  if (!payload) {
    throw new Error("Payroll Head data is required.");
  }

  const response = await coreSettingsClient.patch(
    `/PayrollHead/UpdatePayrollHeadRatePartA/${groupId}`,
    payload,
    { module: "payroll" }
  );

  return response.data;
};

// =============== Update Payroll Head Part B ===============

export const updatePayrollHeadRatePartB = async (groupId, payload) => {
  if (!groupId) {
    throw new Error("Payroll Group ID is required.");
  }

  if (!payload) {
    throw new Error("Payroll Head data is required.");
  }

  const response = await coreSettingsClient.patch(
    `/PayrollHead/UpdatePayrollHeadRatePartB/${groupId}`,
    payload,
    { module: "payroll" }
  );

  return response.data;
};
