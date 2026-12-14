import type { Component } from 'solid-js';
import { Card, CardContent, StatusMark } from '@eywaria-libs/ui-library';
import { ActivityFeed, PageHeader, PageStack } from '@eywaria-libs/ui-prebuilt/patterns';
import { RuntimeGate } from '../components/RuntimeGate';
import { presentActivityLevel } from '../presentation/presentActivityLevel';

/**
 * Who arrives: someone asking what the runtime has been doing - usually because something did not
 * happen (no connection, an install that stopped). They want the latest first, what said it, and
 * how much it matters. The list moves when the runtime announces a change; nothing reloads it.
 */
const ActivityPage: Component = () => (
  <PageStack>
    <PageHeader
      variant="compact"
      titleTypographyProps={{ variant: 'h5' }}
      title="Activity"
      description="What the runtime did and saw, newest first. It keeps the latest two hundred."
    />
    <RuntimeGate>
      {(state) => (
        <Card variant="outlined">
          <CardContent>
            <ActivityFeed
              label="Runtime activity"
              emptyMessage="Nothing has happened yet."
              items={[...state().activity].reverse().map((entry) => {
                const level = presentActivityLevel(entry.level);
                return {
                  id: String(entry.id),
                  name: entry.source,
                  action: entry.message,
                  timestamp: new Date(entry.at).toLocaleTimeString(),
                  icon: <StatusMark variant="quiet" tone={level.tone} label={level.label} />,
                };
              })}
            />
          </CardContent>
        </Card>
      )}
    </RuntimeGate>
  </PageStack>
);

export default ActivityPage;
