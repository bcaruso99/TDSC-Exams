import { useState } from "react";
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";

interface StripePaymentFormProps {
  timetableId: string;
  amount: number;
  onPaymentSuccess: () => void;
  onPaymentError: (error: string) => void;
}

export default function StripePaymentForm({ 
  timetableId, 
  amount, 
  onPaymentSuccess, 
  onPaymentError 
}: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentFailed, setPaymentFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      console.error("Stripe not loaded or elements not ready");
      onPaymentError("Payment system not ready. Please try again.");
      return;
    }

    setIsProcessing(true);
    setPaymentFailed(false);

    try {
      // Confirm the payment directly with Stripe
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
        confirmParams: {
          return_url: window.location.origin,
        },
      });

      if (error) {
        console.error("Payment failed:", error);
        setPaymentFailed(true);
        onPaymentError(error.message || "An error occurred while processing your payment.");
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm payment on backend
        await apiRequest("/api/confirm-stripe-payment", "POST", {
          paymentIntentId: paymentIntent.id,
          timetableId,
        });

        // Invalidate payment-related queries
        queryClient.invalidateQueries({ queryKey: [`/api/timetables/${timetableId}/payments`] });
        queryClient.invalidateQueries({ queryKey: [`/api/timetables/${timetableId}/balance`] });

        onPaymentSuccess();
      }
    } catch (error: any) {
      console.error("Error processing payment:", error);
      setPaymentFailed(true);
      onPaymentError("An unexpected error occurred. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(cents / 100);
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="min-h-[150px] p-3 border rounded-lg bg-white">
          <PaymentElement 
            options={{
              layout: {
                type: 'tabs',
                defaultCollapsed: false,
              },
            }}
          />
        </div>
        
        {paymentFailed && (
          <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
            Payment failed. Please check your card details and try again.
          </div>
        )}

        <div className="flex gap-3">
          <Button
            type="submit"
            disabled={!stripe || !elements || isProcessing}
            className="flex-1"
            data-testid="button-pay-now"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              `Pay ${formatCurrency(amount)}`
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}