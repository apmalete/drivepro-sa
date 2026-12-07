
import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  Paper,
  TableContainer,
  Chip,
  Box,
  Typography,
  Tooltip,
  IconButton,
} from "@mui/material";

import {
  Edit,
  Delete,
  Print,
} from "@mui/icons-material";

import type { Payment } from "../types/Payment";

interface Props {
  payments: Payment[];
  onEdit: (payment: Payment) => void;
  onDelete: (id: number) => void;
  onPrint: (payment: Payment) => void;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
  }).format(Number(amount) || 0);

export default function PaymentTable({
  payments,
  onEdit,
  onDelete,
  onPrint,
}: Props) {
  return (
    <Paper
      elevation={0}
      sx={{
        width: "100%",
        minWidth: 0,
        border: "1px solid #e5eaf2",
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      <TableContainer
        sx={{
          width: "100%",
          maxWidth: "100%",
          overflowX: "hidden",
        }}
      >
        <Table
          size="small"
          sx={{
            width: "100%",
            tableLayout: "fixed",
            "& th": {
              fontWeight: 800,
              color: "#52627a",
              fontSize: { xs: 10, sm: 12 },
              textTransform: "uppercase",
              bgcolor: "#f7f9fc",
              py: 2,
              px: { xs: 0.75, sm: 1.5 },
              whiteSpace: "normal",
            },
            "& td": {
              py: 1.75,
              px: { xs: 0.75, sm: 1.5 },
              verticalAlign: "middle",
              overflowWrap: "anywhere",
            },
          }}
        >
          <colgroup>
            <col style={{ width: "19%" }} />
            <col style={{ width: "19%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "21%" }} />
          </colgroup>

          <TableHead>
            <TableRow>
              <TableCell>Receipt Number</TableCell>
              <TableCell>Student</TableCell>
              <TableCell>Payment Date</TableCell>
              <TableCell>Method</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {payments.map((payment) => (
              <TableRow
                key={payment.id}
                hover
                sx={{
                  "&:last-child td": {
                    borderBottom: 0,
                  },
                }}
              >
                <TableCell>
                  <Typography
                    fontWeight={700}
                    sx={{
                      fontSize: { xs: 11, sm: 13 },
                      overflowWrap: "anywhere",
                    }}
                  >
                    {payment.receiptNo || "-"}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Typography
                    fontWeight={600}
                    sx={{
                      fontSize: { xs: 11, sm: 13 },
                      overflowWrap: "anywhere",
                    }}
                  >
                    {payment.studentName || "-"}
                  </Typography>

                  {payment.studentNumber && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        display: "block",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {payment.studentNumber}
                    </Typography>
                  )}
                </TableCell>

                <TableCell
                  sx={{
                    fontSize: { xs: 10, sm: 13 },
                    whiteSpace: "normal",
                  }}
                >
                  {payment.paymentDate || "-"}
                </TableCell>

                <TableCell>
                  <Chip
                    label={payment.paymentMethod || "-"}
                    size="small"
                    variant="outlined"
                    sx={{
                      maxWidth: "100%",
                      "& .MuiChip-label": {
                        px: 0.75,
                        fontSize: { xs: 9, sm: 11 },
                      },
                    }}
                  />
                </TableCell>

                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: 10, sm: 13 },
                    whiteSpace: "normal",
                  }}
                >
                  {formatCurrency(Number(payment.amount))}
                </TableCell>

                <TableCell align="center">
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: { xs: 0, sm: 0.5 },
                      flexWrap: "wrap",
                    }}
                  >
                    <Tooltip title="Edit payment">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => onEdit(payment)}
                        aria-label="Edit payment"
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Print receipt">
                      <IconButton
                        size="small"
                        color="success"
                        onClick={() => onPrint(payment)}
                        aria-label="Print receipt"
                      >
                        <Print fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Delete payment">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          if (payment.id !== undefined) {
                            onDelete(payment.id);
                          }
                        }}
                        aria-label="Delete payment"
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}

            {payments.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <Typography fontWeight={700}>
                    No payments found
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Payments will appear here once recorded.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
