import { BrowserRouter, Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/AppShell"
import { BorrowerDetailPage } from "@/pages/BorrowerDetailPage"
import { BorrowersPage } from "@/pages/BorrowersPage"
import { DashboardPage } from "@/pages/DashboardPage"
import { DebtDetailPage } from "@/pages/DebtDetailPage"
import { DebtsPage } from "@/pages/DebtsPage"
import { LoanDetailPage } from "@/pages/LoanDetailPage"
import { LoansPage } from "@/pages/LoansPage"

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="people" element={<BorrowersPage />} />
          <Route path="people/:id" element={<BorrowerDetailPage />} />
          <Route path="loans" element={<LoansPage />} />
          <Route path="loans/:id" element={<LoanDetailPage />} />
          <Route path="debts" element={<DebtsPage />} />
          <Route path="debts/:id" element={<DebtDetailPage />} />
          <Route path="*" element={<DashboardPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
