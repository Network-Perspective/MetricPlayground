#!/usr/bin/env python3
"""
Extract interaction data from CSV files for demo purposes.

This script:
1. Reads all CSV files from the data folder
2. Filters for Mails and Chat interactions
3. Converts timestamps from GMT to GMT-6 (Central Time)
4. Hashes EventId with MD5 for anonymization
5. Groups interactions by EventId (one EventId = one user action, even if sent to multiple recipients)
6. Filters out users who send messages during off-hours (8pm-6am)
7. Selects 30 random user IDs from filtered set
8. Extracts all interactions where these users are the initiators
9. Anonymizes user IDs (person1-person30, sorted by unique events: person1=most active)
10. Deduplicates interactions (removes duplicate rows from multi-recipient messages)
11. Saves to JSON with source_id, timestamp, interaction_type, and event_id
"""

import csv
import json
import random
import hashlib
from pathlib import Path
from collections import defaultdict
from datetime import datetime, timedelta


def convert_gmt_to_gmt_minus_6(timestamp_str):
    """
    Convert timestamp from GMT to GMT-6 (Central Time).
    Input format: '2025-11-14T00:00:00+00:00'
    Output format: ISO format string with -6 hour offset
    """
    try:
        # Parse the timestamp (assumes it's in GMT/UTC)
        dt = datetime.fromisoformat(timestamp_str.replace('+00:00', ''))

        # Subtract 6 hours
        dt_gmt_minus_6 = dt - timedelta(hours=6)

        # Return as ISO format string
        return dt_gmt_minus_6.isoformat()
    except Exception as e:
        print(f"Warning: Failed to convert timestamp '{timestamp_str}': {e}")
        return timestamp_str


def hash_event_id(event_id):
    """
    Hash an event ID using MD5 for anonymization.
    Returns the hexadecimal digest of the MD5 hash.
    """
    return hashlib.md5(event_id.encode('utf-8')).hexdigest()


def load_all_interactions(data_dir='data'):
    """Load all interactions from CSV files. Only extracts source_id, timestamp, and interaction_type."""
    interactions = []
    source_users = set()

    data_path = Path(data_dir)
    csv_files = sorted(data_path.glob('*.csv'))

    print(f"Found {len(csv_files)} CSV files")

    for csv_file in csv_files:
        print(f"Processing {csv_file.name}...")
        with open(csv_file, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            file_count = 0
            for row in reader:
                # Filter for Mails or Chat only
                if row['InteractionType'] not in ['Mails', 'Chat']:
                    continue

                # Only include rows where SourceVertexId is not empty (user initiated)
                source_id = row['SourceVertexId'].strip()
                if not source_id:
                    continue

                # Convert timestamp from GMT to GMT-6
                timestamp_gmt6 = convert_gmt_to_gmt_minus_6(row['When'])

                # Hash the event_id for anonymization
                raw_event_id = row['EventId'].strip()
                hashed_event_id = hash_event_id(raw_event_id)

                # Store the interaction with columns we need (including EventId for grouping)
                interaction = {
                    'source_id': source_id,
                    'timestamp': timestamp_gmt6,
                    'interaction_type': row['InteractionType'],
                    'event_id': hashed_event_id  # MD5 hash for grouping multi-recipient messages
                }

                interactions.append(interaction)
                source_users.add(source_id)
                file_count += 1

            print(f"  Loaded {file_count} valid interactions")

    print(f"\nTotal interactions loaded: {len(interactions)}")
    print(f"Total unique source users: {len(source_users)}")

    return interactions, source_users


def filter_users_by_hours(interactions, source_users):
    """
    Filter out users who send messages during off-hours (8pm to 6am).
    Returns set of users who only send messages between 6am and 8pm.
    """
    # Group interactions by user
    users_off_hours = set()

    for interaction in interactions:
        user_id = interaction['source_id']
        if user_id not in source_users:
            continue

        # Parse timestamp (already converted to GMT-6)
        timestamp_str = interaction['timestamp']
        try:
            dt = datetime.fromisoformat(timestamp_str)
            hour = dt.hour

            # Check if message was sent between 8pm (20:00) and 6am (06:00)
            if hour >= 20 or hour < 6:
                users_off_hours.add(user_id)
        except Exception as e:
            print(f"Warning: Failed to parse timestamp '{timestamp_str}': {e}")
            continue

    # Filter out users who sent messages during off-hours
    filtered_users = source_users - users_off_hours

    print(f"\nFiltering by hours (6am-8pm only):")
    print(f"  Users with off-hours activity (excluded): {len(users_off_hours)}")
    print(f"  Users with normal hours only: {len(filtered_users)}")

    return filtered_users


def select_random_users(source_users, count=30):
    """Select random users from the source user set."""
    user_list = list(source_users)
    if len(user_list) < count:
        print(f"Warning: Only {len(user_list)} users available, using all of them")
        return set(user_list)

    selected = random.sample(user_list, count)
    return set(selected)


def filter_by_users(interactions, selected_users):
    """Filter interactions to only include those from selected users."""
    filtered = [
        interaction for interaction in interactions
        if interaction['source_id'] in selected_users
    ]
    return filtered


def anonymize_users(selected_users, interactions):
    """
    Create anonymized IDs for source users.
    Source users get person1-person30, ordered by activity (most active = person1)
    Activity is measured by unique EventIds (distinct user actions), not total interactions.
    """
    # Count unique EventIds per user (each EventId = one user action)
    user_event_ids = {}
    user_total_interactions = {}

    for interaction in interactions:
        user_id = interaction['source_id']
        event_id = interaction['event_id']

        if user_id not in user_event_ids:
            user_event_ids[user_id] = set()
            user_total_interactions[user_id] = 0

        user_event_ids[user_id].add(event_id)
        user_total_interactions[user_id] += 1

    # Convert to counts
    user_action_counts = {user: len(events) for user, events in user_event_ids.items()}

    # Sort users by unique event count (descending), then by ID for consistency
    sorted_sources = sorted(
        list(selected_users),
        key=lambda u: (-user_action_counts.get(u, 0), u)
    )

    # Create mapping for source users (person1-person30)
    # person1 = most active, person30 = least active
    source_mapping = {
        user_id: f"person{i+1}"
        for i, user_id in enumerate(sorted_sources)
    }

    print(f"\nAnonymization mapping (sorted by unique events/actions):")
    print(f"  Source users (person1-person30): {len(source_mapping)}")
    most_active = sorted_sources[0]
    least_active = sorted_sources[-1]
    print(f"  Most active user: {most_active} -> person1")
    print(f"    {user_action_counts.get(most_active, 0)} unique events, {user_total_interactions.get(most_active, 0)} total interactions")
    print(f"  Least active user: {least_active} -> person30")
    print(f"    {user_action_counts.get(least_active, 0)} unique events, {user_total_interactions.get(least_active, 0)} total interactions")

    # Create anonymized statistics with unique event counts
    anonymized_event_counts = {}
    anonymized_interaction_counts = {}
    for user_id, anon_id in source_mapping.items():
        anonymized_event_counts[anon_id] = user_action_counts.get(user_id, 0)
        anonymized_interaction_counts[anon_id] = user_total_interactions.get(user_id, 0)

    return source_mapping, anonymized_event_counts, anonymized_interaction_counts


def apply_anonymization(interactions, user_mapping):
    """Apply anonymization mapping to all interactions."""
    anonymized = []

    for interaction in interactions:
        anonymized_interaction = {
            'source_id': user_mapping.get(interaction['source_id'], interaction['source_id']),
            'timestamp': interaction['timestamp'],
            'interaction_type': interaction['interaction_type'],
            'event_id': interaction['event_id']  # Keep event_id for UI to count unique events
        }
        anonymized.append(anonymized_interaction)

    return anonymized


def deduplicate_interactions(interactions):
    """
    Deduplicate interactions by (source_id, event_id).
    When a message is sent to multiple recipients, there are multiple CSV rows
    with the same EventId. We only need one interaction per (user, event) pair.
    """
    seen = set()
    deduplicated = []

    for interaction in interactions:
        key = (interaction['source_id'], interaction['event_id'])
        if key not in seen:
            seen.add(key)
            deduplicated.append(interaction)

    return deduplicated


def generate_statistics(interactions):
    """Generate statistics about the extracted data."""
    stats = {
        'total_interactions': len(interactions),
        'unique_sources': len(set(i['source_id'] for i in interactions)),
        'by_type': defaultdict(int),
        'interactions_per_user': defaultdict(int)
    }

    for interaction in interactions:
        stats['by_type'][interaction['interaction_type']] += 1
        stats['interactions_per_user'][interaction['source_id']] += 1

    # Convert defaultdicts to regular dicts for JSON serialization
    stats['by_type'] = dict(stats['by_type'])
    stats['interactions_per_user'] = dict(stats['interactions_per_user'])

    return stats


def main():
    # Set random seed for reproducibility
    random.seed(42)

    print("="*60)
    print("Extracting Interaction Data for Demo")
    print("="*60)
    print()
    print("Note: Converting all timestamps from GMT to GMT-6 (Central Time)")
    print()

    # Load all interactions
    all_interactions, source_users = load_all_interactions()

    # Filter users to only those with normal working hours (6am-8pm)
    filtered_users = filter_users_by_hours(all_interactions, source_users)

    # Select 30 random users from filtered set
    print("\nSelecting 30 random users (from normal-hours users only)...")
    selected_users = select_random_users(filtered_users, count=30)
    print(f"Selected {len(selected_users)} users")

    # Filter interactions for selected users
    print("\nFiltering interactions for selected users...")
    filtered_interactions = filter_by_users(all_interactions, selected_users)
    print(f"Extracted {len(filtered_interactions)} interactions")

    # Anonymize user IDs (sorted by unique event count)
    print("\nAnonymizing user IDs...")
    user_mapping, event_counts, interaction_counts = anonymize_users(selected_users, filtered_interactions)
    anonymized_interactions = apply_anonymization(filtered_interactions, user_mapping)

    # Deduplicate interactions (same user sending to multiple recipients)
    print("\nDeduplicating interactions...")
    print(f"  Before deduplication: {len(anonymized_interactions)} interactions")
    anonymized_interactions = deduplicate_interactions(anonymized_interactions)
    print(f"  After deduplication: {len(anonymized_interactions)} interactions")
    print(f"  Removed {len(filtered_interactions) - len(anonymized_interactions)} duplicates")

    # Generate statistics (on anonymized data)
    print("\nGenerating statistics...")
    stats = generate_statistics(anonymized_interactions)

    # Add unique event counts to statistics
    stats['unique_events_per_user'] = event_counts
    stats['total_unique_events'] = sum(event_counts.values())

    print("\nStatistics:")
    print(f"  Total interactions: {stats['total_interactions']}")
    print(f"  Total unique events (user actions): {stats['total_unique_events']}")
    print(f"  Unique source users: {stats['unique_sources']}")
    print(f"  By type:")
    for itype, count in stats['by_type'].items():
        print(f"    {itype}: {count}")
    print(f"\n  Unique events per user (min/max/avg):")
    event_counts_list = list(event_counts.values())
    print(f"    Min: {min(event_counts_list)}")
    print(f"    Max: {max(event_counts_list)}")
    print(f"    Avg: {sum(event_counts_list) / len(event_counts_list):.1f}")
    print(f"\n  Total interactions per user (min/max/avg):")
    interaction_counts_list = list(interaction_counts.values())
    print(f"    Min: {min(interaction_counts_list)}")
    print(f"    Max: {max(interaction_counts_list)}")
    print(f"    Avg: {sum(interaction_counts_list) / len(interaction_counts_list):.1f}")

    # Get anonymized user list
    anonymized_users = sorted([f"person{i+1}" for i in range(len(selected_users))])

    # Prepare output data
    output_data = {
        'metadata': {
            'extracted_at': datetime.now().isoformat(),
            'num_users': len(selected_users),
            'num_interactions': len(anonymized_interactions),
            'num_unique_events': stats['total_unique_events'],
            'timezone': 'GMT-6 (Central Time)',
            'note': 'All timestamps have been converted from GMT to GMT-6',
            'hours_filter': 'Only includes users who send messages between 6am-8pm (no off-hours activity)',
            'event_grouping': 'Interactions are grouped by EventId - multiple recipients of same message share EventId',
            'user_ordering': 'Users are sorted by unique event count (distinct user actions), not total interactions. person1=most active, person30=least active',
            'statistics': stats
        },
        'users': anonymized_users,
        'interactions': anonymized_interactions
    }

    # Save to JSON
    output_file = 'demo_interactions.json'
    print(f"\nSaving to {output_file}...")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, indent=2)

    print(f"\n{'='*60}")
    print(f"✓ Successfully saved {len(filtered_interactions)} interactions to {output_file}")
    print(f"{'='*60}")


if __name__ == '__main__':
    main()
