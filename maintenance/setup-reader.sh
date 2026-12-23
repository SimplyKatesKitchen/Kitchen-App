#!/usr/bin/env bash
# Run once in the Kitchen owner's Google Cloud Shell after reviewing the IAM grants.
set -euo pipefail
project=gen-lang-client-0844833732
database=ai-studio-ccd7795b-abd8-44a4-9062-6e3981be9d77
[[ "$(gcloud config get-value account)" == mynewline2025s@gmail.com ]] || { echo "Wrong Google identity"; exit 1; }
[[ "$(gcloud config get-value project)" == "$project" ]] || { echo "Select the Kitchen project"; exit 1; }
number=$(gcloud projects describe "$project" --format='value(projectNumber)')
[[ "$number" =~ ^[0-9]+$ ]]
gcloud firestore databases describe --database="$database" --project="$project" --format='value(name)' | grep -Fx "projects/$project/databases/$database"
reader="kitchen-backup@$project.iam.gserviceaccount.com"
pool="projects/$number/locations/global/workloadIdentityPools/kitchen-vault"
repo=SimplyKatesKitchen/Kitchen-Vault
# Stop on existing resources to avoid reusing a trust relationship.
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project="$project"
gcloud iam workload-identity-pools create kitchen-vault --location=global --project="$project"
gcloud iam workload-identity-pools providers create-oidc github --location=global --project="$project" \
  --workload-identity-pool=kitchen-vault --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping='google.subject=assertion.sub,attribute.repository=assertion.repository' \
  --attribute-condition="assertion.repository_owner_id=='372429870' && assertion.repository=='$repo' && assertion.repository_visibility=='private' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='$repo/.github/workflows/nightly.yml@refs/heads/main' && assertion.event_name in ['schedule','workflow_dispatch']"
gcloud iam service-accounts create kitchen-backup --project="$project"
gcloud iam service-accounts add-iam-policy-binding "$reader" --project="$project" \
  --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$pool/attribute.repository/$repo"
gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$reader" \
  --role=roles/datastore.viewer --condition="title=KitchenDatabaseOnly,expression=resource.name=='projects/$project/databases/$database'"
echo "KITCHEN_WIF=$pool/providers/github"
echo "KITCHEN_READER=$reader"
