#!/bin/bash
# Run in AWS CloudShell (us-west-1), not on the server:  bash setup_ses_domain.sh [--grant-instance-role]
# 1) creates the SES domain identity for 3demayo.com with Easy DKIM
# 2) if Route 53 hosts 3demayo.com, adds the DKIM CNAMEs and a DMARC record for you; otherwise prints the records to add at your DNS host
# 3) with --grant-instance-role, lets the web server's EC2 role send mail only from this domain
# Prints no secrets. Safe to run twice.
set -u
R=us-west-1; D=3demayo.com; INST=i-0bea4767802cff93b
echo "== SES domain identity =="
if aws sesv2 get-email-identity --email-identity $D --region $R >/dev/null 2>&1; then echo "already exists"; else
  aws sesv2 create-email-identity --email-identity $D --region $R --query '[IdentityType,DkimAttributes.Status]' --output text || exit 1; fi
TOKENS=$(aws sesv2 get-email-identity --email-identity $D --region $R --query 'DkimAttributes.Tokens' --output text)
ZONE=$(aws route53 list-hosted-zones-by-name --dns-name $D --query "HostedZones[?Name=='$D.'].Id | [0]" --output text 2>/dev/null)
if [ -n "$ZONE" ] && [ "$ZONE" != "None" ]; then
  echo "== Route 53 zone found ($ZONE): adding records =="
  CH='{"Changes":['
  for t in $TOKENS; do CH+="{\"Action\":\"UPSERT\",\"ResourceRecordSet\":{\"Name\":\"$t._domainkey.$D\",\"Type\":\"CNAME\",\"TTL\":1800,\"ResourceRecords\":[{\"Value\":\"$t.dkim.amazonses.com\"}]}},"; done
  CH+='{"Action":"UPSERT","ResourceRecordSet":{"Name":"_dmarc.'$D'","Type":"TXT","TTL":1800,"ResourceRecords":[{"Value":"\"v=DMARC1; p=none; rua=mailto:hola@'$D'\""}]}}]}'
  aws route53 change-resource-record-sets --hosted-zone-id "$ZONE" --change-batch "$CH" --query 'ChangeInfo.Status' --output text
else
  echo "== No Route 53 zone for $D. Add these at your DNS host =="
  for t in $TOKENS; do echo "CNAME  $t._domainkey.$D  ->  $t.dkim.amazonses.com"; done
  echo 'TXT    _dmarc.'$D'  ->  "v=DMARC1; p=none; rua=mailto:hola@'$D'"'
fi
echo "== status (DKIM can take a few minutes to hours; wait for SUCCESS) =="
aws sesv2 get-email-identity --email-identity $D --region $R --query '[VerifiedForSendingStatus,DkimAttributes.Status]' --output text
if [ "${1:-}" = "--grant-instance-role" ]; then
  PROF=$(aws ec2 describe-instances --instance-ids $INST --region $R --query 'Reservations[0].Instances[0].IamInstanceProfile.Arn' --output text)
  ROLE=$(aws iam get-instance-profile --instance-profile-name "${PROF##*/}" --query 'InstanceProfile.Roles[0].RoleName' --output text)
  ACCT=$(aws sts get-caller-identity --query Account --output text)
  echo "== granting ses:SendEmail on identity $D to role $ROLE =="
  aws iam put-role-policy --role-name "$ROLE" --policy-name ses-send-3demayo --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"ses:SendEmail\",\"ses:SendRawEmail\"],\"Resource\":\"arn:aws:ses:$R:$ACCT:identity/$D\"}]}" && echo done
fi
