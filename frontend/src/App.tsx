// import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
// import SignUp from './pages/auth/SignUp'
// import SignIn from './pages/auth/SignIn'
// import Dashboard from './pages/Dashboard'
// import './App.css'

// function App() {

//   return (
//     <>
//       <BrowserRouter>
//         <Routes>
//           <Route path="/" element={<Navigate to="/login" replace />} />
//           <Route path="/signup" element={<SignUp />} />
//           <Route path="/login" element={<SignIn />} />
//           <Route path="/dashboard" element={<Dashboard />} />
//         </Routes>
//       </BrowserRouter>
//     </>
//   )
// }

// export default App


import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./pages/auth/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/users/AllUsers";
import Login from "./pages/auth/SignIn";
import CustomersList from './pages/customers/AllCustomers';
//import AddCustomer from './pages/customers/AddCustomer-bak';
import ViewCustomer from './pages/customers/ViewCustomer'
//import EditCustomer from "./pages/customers/EditCustomer-bak";

import CustomerForm from './pages/customers/CustomerForm';

import ProductsList from './pages/products/ProductsList';
import ProductForm from './pages/products/ProductForm';
import ViewProduct from './pages/products/ViewProduct';

import CompanyInfo from './pages/comapny/CompanyInfo';

import QuotationList from './pages/quotations/QuotationList';
import QuotationForm from './pages/quotations/QuotationForm';
import ViewQuotation from './pages/quotations/ViewQuotation';

import InvoiceList from './pages/invocies/InvoiceList';
import InvoiceForm from './pages/invocies/InvoiceForm';
import ViewInvoice from './pages/invocies/ViewInvoice';

import PaymentList from './pages/payments/PaymentList';
import PaymentForm from './pages/payments/PaymentForm';
import ViewPayment from './pages/payments/ViewPayment';
import DirectInvoiceForm from './pages/invocies/DirectInvoiceForm';

import QuotationReport from './pages/reports/QuotationReport';
import InvoiceReport from './pages/reports/InvoiceReport';
import PaymentReport from './pages/reports/PaymentReport';


import SignUp from "./pages/auth/SignUp";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/users" element={<Users />} />

            <Route path="/signup" element={<SignUp />} />

            <Route path="/customers" element={<CustomersList />} />
            {/* <Route path="/customers/add" element={<AddCustomer />} /> */}
            <Route path="/customers/view/:id" element={<ViewCustomer />} />
            {/* <Route path="/customers/edit/:id" element={<EditCustomer />} /> */}
            <Route path="/customers/add" element={<CustomerForm />} />
            <Route path="/customers/edit/:id" element={<CustomerForm />} />

            <Route path="/products" element={<ProductsList />} />
            <Route path="/products/add" element={<ProductForm />} />
            <Route path="/products/edit/:id" element={<ProductForm />} />
            <Route path="/products/view/:id" element={<ViewProduct />} />

            <Route path="/company" element={<CompanyInfo />} />

            <Route path="/quotations" element={<QuotationList />} />
            <Route path="/quotations/add" element={<QuotationForm />} />
            <Route path="/quotations/view/:id" element={<ViewQuotation />} />
            <Route path="/quotations/edit/:id" element={<QuotationForm />}/>

            <Route path="/invoices" element={<InvoiceList />} />
            <Route path="/invoices/add" element={<InvoiceForm />} />
            <Route path="/invoices/view/:id" element={<ViewInvoice />} />
            <Route path="/invoices/edit/:id" element={<InvoiceForm />}/>
            <Route path="/invoices/direct" element={<DirectInvoiceForm />} />

            <Route path="/payments" element={<PaymentList />} />
            <Route path="/payments/add" element={<PaymentForm />} />
            <Route path="/payments/view/:id" element={<ViewPayment />} />

            <Route path="/reports/quotations" element={<QuotationReport />} />
            <Route path="/reports/invoices" element={<InvoiceReport />} />
            <Route path="/reports/payments" element={<PaymentReport />} />

          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App