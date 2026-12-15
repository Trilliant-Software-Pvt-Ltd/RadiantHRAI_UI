import { Route } from "react-router-dom";

import Login from "../pages/Login/Login";
import MfaVerification from "../mfa/MfaVerification";
import MfaEnrollment from "../mfa/MfaEnrollment";
import PublicRoute from "../../routes/PublicRoute";
// import PublicRoute from "../../routes/PublicRoute";

const authRoutes = (
    <>
        <Route
            path="/login"
            element={
                <PublicRoute>
                    <Login />
                </PublicRoute>
            }
        />
        <Route path="/mfa/verify" element={<MfaVerification />} />
        <Route path="/mfa/enroll" element={<MfaEnrollment />} />
        <Route path="/mfa/replace" element={<MfaEnrollment />} />
    </>
);

export default authRoutes;