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
