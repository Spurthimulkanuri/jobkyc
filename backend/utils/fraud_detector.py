import re

# Fraud detection keywords and regular expression patterns
PAYMENT_DEMANDS = [
    r"registration (fee|charge|deposit)",
    r"refundable (deposit|fee)",
    r"processing fee",
    r"pay for (training|kit|materials|software)",
    r"security deposit",
    r"deposit money",
    r"purchase equipment",
    r"fee required"
]

TOO_GOOD_TO_BE_TRUE = [
    r"earn \d+ (daily|weekly|a day|per day)",
    r"make \d+ (daily|weekly|a day|per day)",
    r"get paid \d+ per hour for doing nothing",
    r"guaranteed income",
    r"work only \d+ (hr|hour|mins)s? (a|per) day",
    r"easy money",
    r"no experience required.*earn \d+"
]

SUSPICIOUS_CONTACTS = [
    r"whatsapp (us|me|at|on)",
    r"contact (us|me) on whatsapp",
    r"telegram group",
    r"send message to \+?\d{10,12}"
]

SUSPICIOUS_PAYMENT_METHODS = [
    r"crypto",
    r"bitcoin",
    r"western union",
    r"gift card",
    r"money gram"
]

def analyze_job_posting(title, description, requirements):
    """
    Analyzes job details for potential fraud patterns.
    Returns:
        is_flagged (bool): True if potential fraud is detected (score > 0.4)
        score (float): Fraud risk score between 0.0 and 1.0
        reasons (list): List of matching scam patterns found
    """
    combined_text = f"{title} {description} {requirements}".lower()
    
    score = 0.0
    reasons = []
    
    # 1. Check for payment demands (High risk: +0.4 each)
    for pattern in PAYMENT_DEMANDS:
        if re.search(pattern, combined_text):
            score += 0.4
            reasons.append(f"Demands advance payment/fee: '{pattern}'")
            
    # 2. Check for "too good to be true" claims (Medium-High risk: +0.3 each)
    for pattern in TOO_GOOD_TO_BE_TRUE:
        if re.search(pattern, combined_text):
            score += 0.3
            reasons.append(f"Suspicious earnings promise: '{pattern}'")
            
    # 3. Check for WhatsApp / Telegram recruitment redirects (Medium risk: +0.2 each)
    for pattern in SUSPICIOUS_CONTACTS:
        if re.search(pattern, combined_text):
            score += 0.25
            reasons.append(f"Redirects to personal messaging apps: '{pattern}'")

    # 4. Check for suspicious payment channels (Medium risk: +0.25 each)
    for pattern in SUSPICIOUS_PAYMENT_METHODS:
        if re.search(pattern, combined_text):
            score += 0.25
            reasons.append(f"Mentions suspicious payment methods: '{pattern}'")

    # 5. Length checks (Spam/Lazy posts: +0.15)
    if len(description.strip()) < 30:
        score += 0.15
        reasons.append("Job description is too short / lacks detail")
        
    # Cap score at 1.0
    score = min(score, 1.0)
    
    # Flag if score is 0.4 or higher
    is_flagged = score >= 0.4
    
    return is_flagged, score, reasons
