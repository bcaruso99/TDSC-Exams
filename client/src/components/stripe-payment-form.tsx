import { useState, useEffect } from "react";
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CreditCard, Loader2 } from "lucide-react";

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
      return;
    }

    setIsProcessing(true);
    setPaymentFailed(false);

    try {
      // First, submit the form to ensure all elements are ready
      const { error: submitError } = await elements.submit();
      if (submitError) {
        console.error("Form submission error:", submitError);
        setPaymentFailed(true);
        onPaymentError(submitError.message || "Please check your payment information and try again.");
        setIsProcessing(false);
        return;
      }

      // Then confirm the payment with Stripe
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      });

      if (error) {
        console.error("Payment failed:", error);
        setPaymentFailed(true);
        onPaymentError(error.message || "An error occurred while processing your payment.");
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm payment on backend
        await apiRequest("POST", "/api/confirm-stripe-payment", {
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
        <div className="min-h-[200px] p-4 border rounded-lg">
          <PaymentElement 
            options={{
              layout: 'tabs',
              fields: {
                billingDetails: 'never',
              },
              terms: {
                card: 'never',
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
            disabled={!stripe || isProcessing}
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