
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  InputAdornment,
  Grid,
} from "@mui/material";

import {
  Add,
  Search,
  Payments as PaymentsIcon,
  ReceiptLong,
  AccountBalanceWallet,
} from "@mui/icons-material";

import PaymentForm from "../Components/PaymentForm";
import PaymentTable from "../Components/PaymentTable";

import type { Payment } from "../types/Payment";
import type { Student } from "../types/Student";

import {
  getPayments,
  addPayment,
  updatePayment,
  deletePayment,
} from "../services/paymentService";

import { getStudents } from "../services/studentService";
import { generatePaymentReceipt } from "../utils/pdfGenerator";

const emptyPayment: Payment = {
  receiptNo: "",
  studentId: 0,
  studentName: "",
  studentNumber: "",
  courseFee: 0,
  amountPaid: 0,
  balance: 0,
  paymentDate: new Date().toISOString().split("T")[0],
  paymentMethod: "Cash",
  amount: 0,
  reference: "",
  notes: "",
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
  }).format(Number(amount) || 0);

const surface = {
  borderRadius: 3,
  border: "1px solid #e5eaf2",
  boxShadow: "0 3px 15px rgba(20,40,80,0.04)",
};

export default function Payments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [payment, setPayment] = useState<Payment>(emptyPayment);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    void loadPayments();
    void loadStudents();
  }, []);

  async function loadPayments() {
    try {
      const data = await getPayments();
      setPayments(data);
    } catch (error) {
      console.error("Error loading payments:", error);
    }
  }

  async function loadStudents() {
    try {
      const data = await getStudents();
      setStudents(data);
    } catch (error) {
      console.error("Error loading students:", error);
    }
  }

  const filteredPayments = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return payments;

    return payments.filter((item) =>
      [
        item.receiptNo,
        item.studentName,
        item.studentNumber,
        item.paymentMethod,
        item.reference,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [payments, search]);

  const totalCollected = useMemo(
    () =>
      payments.reduce(
        (total, item) => total + (Number(item.amount) || 0),
        0
      ),
    [payments]
  );

  const totalTransactions = payments.length;

  const averagePayment =
    totalTransactions > 0
      ? totalCollected / totalTransactions
      : 0;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name === "studentId") {
      const student = students.find(
        (s) => s.id === Number(value)
      );

      if (student) {
        setPayment({
          ...payment,
          studentId: student.id!,
          studentName: student.fullname,
          studentNumber: student.studentNo,
          courseFee: Number(student.courseFee),
          amountPaid: Number(student.amountPaid),
          balance: Number(student.balance),
        });
      }

      return;
    }

    if (name === "amount") {
      const amount = Number(value);

      setPayment({
        ...payment,
        amount,
        balance:
          payment.courseFee -
          (payment.amountPaid + amount),
      });

      return;
    }

    setPayment({
      ...payment,
      [name]: value,
    });
  };

  const handleNew = () => {
    setPayment({
      ...emptyPayment,
      receiptNo: `REC${Date.now()}`,
      paymentDate: new Date().toISOString().split("T")[0],
    });

    setOpen(true);
  };

  const handleSave = async () => {
    try {
      if (payment.id) {
        await updatePayment(payment.id, payment);
      } else {
        await addPayment(payment);
      }

      alert("Payment saved successfully.");

      setOpen(false);
      setPayment(emptyPayment);

      await loadPayments();
    } catch (error) {
      console.error("Error saving payment:", error);
      alert("Failed to save payment.");
    }
  };

  const handleEdit = (selectedPayment: Payment) => {
    setPayment(selectedPayment);
    setOpen(true);
  };

  const handlePrint = (selectedPayment: Payment) => {
    const student =
      students.find(
        (s) => s.id === selectedPayment.studentId
      ) || null;

    generatePaymentReceipt(selectedPayment, student);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this payment?")) {
      return;
    }

    try {
      await deletePayment(id);
      await loadPayments();
    } catch (error) {
      console.error("Error deleting payment:", error);
      alert("Failed to delete payment.");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f4f7fb",
        p: { xs: 2, md: 4 },
        boxSizing: "border-box",
        width: "100%",
        minWidth: 0,
        overflowX: "hidden",
      }}
    >
      <Box
        sx={{
          maxWidth: 1600,
          width: "100%",
          mx: "auto",
          minWidth: 0,
        }}
      >
        {/* PAGE HEADER */}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
            mb: 4,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              fontWeight={800}
              color="#172b4d"
            >
              Payments
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ mt: 0.8 }}
            >
              Manage student payments and receipts.
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleNew}
            sx={{
              bgcolor: "#173b70",
              borderRadius: 2,
              px: 3,
              py: 1.2,
              textTransform: "none",
              fontWeight: 700,
              "&:hover": {
                bgcolor: "#102c55",
              },
            }}
          >
            New Payment
          </Button>
        </Box>

        {/* SUMMARY CARDS */}

        <Grid
          container
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Paper
              sx={{
                ...surface,
                p: 2.5,
                height: "100%",
              }}
            >
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    color="text.secondary"
                    variant="body2"
                  >
                    Total Collected
                  </Typography>

                  <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{ mt: 1, color: "#173b70" }}
                  >
                    {formatCurrency(totalCollected)}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: "#e7f5ed",
                    color: "#16834b",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AccountBalanceWallet />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Paper
              sx={{
                ...surface,
                p: 2.5,
                height: "100%",
              }}
            >
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    color="text.secondary"
                    variant="body2"
                  >
                    Total Transactions
                  </Typography>

                  <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{ mt: 1, color: "#173b70" }}
                  >
                    {totalTransactions}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: "#eaf1ff",
                    color: "#2563a6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ReceiptLong />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Paper
              sx={{
                ...surface,
                p: 2.5,
                height: "100%",
              }}
            >
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    color="text.secondary"
                    variant="body2"
                  >
                    Average Payment
                  </Typography>

                  <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{ mt: 1, color: "#173b70" }}
                  >
                    {formatCurrency(averagePayment)}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: "#f3eaff",
                    color: "#7e45b5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PaymentsIcon />
                </Box>
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* PAYMENT RECORDS */}

        <Paper
          sx={{
            ...surface,
            p: { xs: 2, sm: 3 },
            width: "100%",
            minWidth: 0,
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: { xs: "stretch", sm: "center" },
              flexDirection: { xs: "column", sm: "row" },
              gap: 2,
              mb: 2.5,
              minWidth: 0,
            }}
          >
            <Box>
              <Typography
                variant="h6"
                fontWeight={800}
                color="#172b4d"
              >
                Payment Records
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
              >
                {filteredPayments.length} payment(s) displayed
              </Typography>
            </Box>

            <TextField
              size="small"
              placeholder="Search payments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{
                width: { xs: "100%", sm: 300 },
                maxWidth: "100%",
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          <PaymentTable
            payments={filteredPayments}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onPrint={handlePrint}
          />
        </Paper>
      </Box>

      {/* PAYMENT FORM */}

      <PaymentForm
        open={open}
        payment={payment}
        students={students}
        onClose={() => setOpen(false)}
        onChange={handleChange}
        onSave={handleSave}
      />
    </Box>
  );
}
