import os
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch

output_dir = "sample_documents"
os.makedirs(output_dir, exist_ok=True)

# 1. HR Resume Text File
resume_text = """RESUME: Priya Sharma
Email: priya.sharma_tech@gmail.com
Phone: +91-9876543210
Location: Bengaluru, India
Aadhaar Number: 4123 5432 9876
PAN: ABXPR9876Y

Summary:
Senior Software Engineer with 5 years of experience at TechCorp India. 
My previous manager, Rahul Verma, recommended I apply for this position. 
Salary expected: Paid direct deposit to ICICI Bank, IFSC Code: ICIC0001234.
"""
with open(os.path.join(output_dir, "01_HR_Resume_Priya.txt"), "w") as f:
    f.write(resume_text)

# 2. Customer Support Chat Log
chat_log = """--- CHAT TRANSCRIPT ---
Agent: Hello, welcome to HDFC Bank Support. How can I help you today?
Customer: Hi, this is Rajesh Gupta. I lost my credit card while traveling in Mumbai.
Agent: I can help with that, Rajesh. For security, please confirm your 16-digit card number.
Customer: It's 4321 8765 0987 1111.
Agent: Thank you. And what is the registered email address and phone number on the account?
Customer: The email is rajesh.gupta.mumbai@yahoo.co.in and my phone is 9123456780.
Agent: Your card has been blocked. We will send a replacement to your home in Andheri West.
"""
with open(os.path.join(output_dir, "02_Support_Chat_Transcript.txt"), "w") as f:
    f.write(chat_log)

# 3. Medical Report (PDF)
def create_medical_pdf():
    pdf_path = os.path.join(output_dir, "03_Patient_Medical_Record.pdf")
    c = canvas.Canvas(pdf_path, pagesize=letter)
    
    # Title
    c.setFont("Helvetica-Bold", 16)
    c.drawString(1 * inch, 10 * inch, "APOLLO HOSPITALS - CONFIDENTIAL PATIENT RECORD")
    
    # Content
    c.setFont("Helvetica", 12)
    text = c.beginText(1 * inch, 9.5 * inch)
    text.setLeading(14)
    lines = [
        "Patient Name: Anjali Desai",
        "Age: 32",
        "Gender: Female",
        "Contact Number: +91-8888899999",
        "Emergency Contact: Amit Desai (Husband)",
        "Email Address: anjali.desai88@hotmail.com",
        "Aadhaar Number: 8888 7777 6666",
        "",
        "Clinical Notes:",
        "Patient admitted on 12-Oct-2023 with severe migranes.",
        "Attending Physician: Dr. Sneha Patil.",
        "Patient lives in Pune, Maharashtra. She was prescribed Sumatriptan 50mg.",
        "",
        "Billing Information:",
        "Cleared 15,000 INR bill via Mastercard: 5123 4567 8901 2345."
    ]
    for line in lines:
        text.textLine(line)
    
    c.drawText(text)
    c.save()

create_medical_pdf()

# 4. Legal Rental Agreement Text File
rental_text = """RENTAL AGREEMENT

This Agreement is made on 1st January 2024 between Mr. Vikram Singh (Landlord) 
and Miss Nneka Ojo (Tenant).

1. The Tenant shall pay a monthly rent of 25,000 INR to the Landlord's SBI Bank Account.
2. The Landlord's PAN Card is CGFPB4321M.
3. The Tenant's Aadhaar Card is 1111 2222 3333.
4. The property is located at 45 MG Road, Bangalore, Karnataka.
5. In case of emergency, the Tenant can be reached at nneka.student@gmail.com.
"""
with open(os.path.join(output_dir, "04_Rental_Agreement_Legal.txt"), "w") as f:
    f.write(rental_text)


print(f"Successfully generated 4 realistic sample documents with fake Indian PII in the '{output_dir}' folder!")
